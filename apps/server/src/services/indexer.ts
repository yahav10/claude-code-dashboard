import type Database from 'better-sqlite3';
import { scanClaudeSessions, type ScannedFile } from './scanner.js';
import { createQueries, type Queries } from '../db/queries.js';
import type { WorkerOutput, ParsedMessage } from '../workers/parse-worker.js';

const MAX_CONCURRENT_WORKERS = 4;

export interface IndexingProgress {
  total: number;
  processed: number;
  skipped: number;
  errors: number;
}

function upsertSessionData(
  queries: Queries,
  output: WorkerOutput,
  file: ScannedFile,
): void {
  const { summary, messages } = output;

  queries.upsertSession.run({
    id: summary.sessionId,
    project_path: summary.projectPath ?? '',
    git_branch: summary.gitBranch ?? null,
    first_prompt: summary.firstPrompt ?? null,
    message_count: summary.messageCount,
    created_at: summary.createdAt ?? null,
    modified_at: summary.modifiedAt ?? null,
    duration_ms: summary.durationMs,
    file_path: file.path,
    file_mtime: file.mtime,
  });

  // Delete old messages and re-insert
  queries.deleteSessionMessages.run(summary.sessionId);

  for (const msg of messages) {
    queries.upsertMessage.run({
      id: msg.id,
      session_id: msg.sessionId,
      type: msg.type,
      timestamp: msg.timestamp,
      parent_uuid: msg.parentUuid,
      model: msg.model,
      tool_name: msg.toolName,
      input_tokens: msg.inputTokens,
      output_tokens: msg.outputTokens,
      cache_read_tokens: msg.cacheReadTokens,
      cache_creation_tokens: msg.cacheCreationTokens,
      cost_usd: msg.costUsd,
      is_error: msg.isError ? 1 : 0,
      content_preview: msg.contentPreview,
    });
  }

  queries.upsertSessionStats.run({
    session_id: summary.sessionId,
    total_input_tokens: summary.totalInputTokens,
    total_output_tokens: summary.totalOutputTokens,
    total_cache_read_tokens: summary.totalCacheReadTokens,
    total_cost_usd: summary.totalCostUsd,
    tool_call_count: summary.toolCallCount,
    error_count: summary.errorCount,
    models_used: JSON.stringify(summary.modelsUsed),
    unique_tools: JSON.stringify(summary.uniqueTools),
  });
}

export async function runFullIndex(
  db: Database.Database,
  onProgress?: (progress: IndexingProgress) => void,
): Promise<IndexingProgress> {
  const queries = createQueries(db);
  const files = scanClaudeSessions();

  const progress: IndexingProgress = {
    total: files.length,
    processed: 0,
    skipped: 0,
    errors: 0,
  };

  // Filter to only files that need re-indexing (mtime changed)
  const filesToIndex: ScannedFile[] = [];
  for (const file of files) {
    const existingMtime = queries.getFileMtime(file.path);
    if (existingMtime !== null && existingMtime === file.mtime) {
      progress.skipped++;
      progress.processed++;
      continue;
    }
    filesToIndex.push(file);
  }

  if (filesToIndex.length === 0) {
    progress.processed = progress.total;
    onProgress?.(progress);
    return progress;
  }

  // Process in batches to limit concurrency
  const batches: ScannedFile[][] = [];
  for (let i = 0; i < filesToIndex.length; i += MAX_CONCURRENT_WORKERS) {
    batches.push(filesToIndex.slice(i, i + MAX_CONCURRENT_WORKERS));
  }

  // Wrap DB inserts in a transaction for each batch
  const insertBatch = db.transaction((outputs: Array<{ output: WorkerOutput; file: ScannedFile }>) => {
    for (const { output, file } of outputs) {
      upsertSessionData(queries, output, file);
    }
  });

  for (const batch of batches) {
    const results = await Promise.allSettled(
      batch.map((file) =>
        parseWorkerDirect(file),
      ),
    );

    const successful: Array<{ output: WorkerOutput; file: ScannedFile }> = [];

    for (let i = 0; i < results.length; i++) {
      progress.processed++;
      const result = results[i];
      if (result.status === 'fulfilled') {
        if (result.value.error) {
          progress.errors++;
        } else {
          successful.push({ output: result.value, file: batch[i] });
        }
      } else {
        progress.errors++;
      }
    }

    if (successful.length > 0) {
      insertBatch(successful);
    }

    onProgress?.(progress);
  }

  return progress;
}

// Direct in-process parsing (no worker threads) — simpler and works with tsx
async function parseWorkerDirect(file: ScannedFile): Promise<WorkerOutput> {
  const { parseSessionFile, buildSessionSummary } = await import('@csi/session-parser');
  const { calculateMessageCost } = await import('@csi/cost-engine');

  try {
    const { records } = await parseSessionFile(file.path);
    const summary = buildSessionSummary(file.sessionId, records);

    const messages: ParsedMessage[] = records.map((record, index) => {
      const base: ParsedMessage = {
        id: `${file.sessionId}-${index}`,
        sessionId: file.sessionId,
        type: record.type,
        timestamp: 'timestamp' in record && record.timestamp ? record.timestamp : new Date().toISOString(),
        parentUuid: null,
        model: null,
        toolName: null,
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        cacheCreationTokens: 0,
        costUsd: 0,
        isError: false,
        contentPreview: null,
      };

      switch (record.type) {
        case 'user': {
          if ('uuid' in record) base.id = record.uuid;
          const content = record.message.content;
          if (typeof content === 'string') base.contentPreview = content.slice(0, 500);
          else if (Array.isArray(content) && content.length > 0) base.contentPreview = content[0].text.slice(0, 500);
          break;
        }
        case 'assistant': {
          if ('uuid' in record) base.id = record.uuid;
          base.model = record.message.model ?? null;
          const usage = record.message.usage;
          if (usage && base.model) {
            base.inputTokens = usage.input_tokens;
            base.outputTokens = usage.output_tokens;
            base.cacheReadTokens = usage.cache_read_input_tokens;
            base.cacheCreationTokens = usage.cache_creation_input_tokens;
            const cost = calculateMessageCost(usage, base.model);
            base.costUsd = cost.totalCost;
          }
          const msgContent = record.message.content;
          if (Array.isArray(msgContent)) {
            for (const block of msgContent) {
              if (block.type === 'text') { base.contentPreview = block.text.slice(0, 500); break; }
            }
          }
          break;
        }
        case 'tool_use': {
          if ('uuid' in record) base.id = record.uuid;
          base.toolName = record.toolName ?? null;
          break;
        }
        case 'tool_result': {
          if ('uuid' in record) base.id = record.uuid;
          base.parentUuid = record.parentUuid ?? null;
          base.toolName = record.toolName ?? null;
          base.isError = record.isError ?? false;
          if (typeof record.result === 'string') base.contentPreview = record.result.slice(0, 500);
          break;
        }
      }

      return base;
    });

    return { sessionId: file.sessionId, filePath: file.path, summary, messages };
  } catch (err) {
    return {
      sessionId: file.sessionId,
      filePath: file.path,
      summary: buildSessionSummary(file.sessionId, []),
      messages: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
