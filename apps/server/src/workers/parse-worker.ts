import { parentPort, workerData } from 'worker_threads';
import { parseSessionFile } from '@csi/session-parser';
import { buildSessionSummary } from '@csi/session-parser';
import { calculateMessageCost } from '@csi/cost-engine';
import type { SessionRecord, TokenUsage } from '@csi/shared-types';

export interface WorkerInput {
  filePath: string;
  sessionId: string;
}

export interface ParsedMessage {
  id: string;
  sessionId: string;
  type: string;
  timestamp: string;
  parentUuid: string | null;
  model: string | null;
  toolName: string | null;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheCreationTokens: number;
  costUsd: number;
  isError: boolean;
  contentPreview: string | null;
}

export interface WorkerOutput {
  sessionId: string;
  filePath: string;
  summary: ReturnType<typeof buildSessionSummary>;
  messages: ParsedMessage[];
  error?: string;
}

function extractContentPreview(record: SessionRecord): string | null {
  switch (record.type) {
    case 'user': {
      const content = record.message.content;
      if (typeof content === 'string') return content.slice(0, 500);
      if (Array.isArray(content) && content.length > 0) {
        const textBlock = content.find((b: Record<string, unknown>) => b.type === 'text') as { text?: string } | undefined;
        if (textBlock?.text) return textBlock.text.slice(0, 500);
      }
      return null;
    }
    case 'assistant': {
      const content = record.message.content;
      if (!Array.isArray(content)) return null;
      for (const block of content) {
        if (block.type === 'text') return block.text.slice(0, 500);
      }
      return null;
    }
    case 'tool_result': {
      const result = record.result;
      if (typeof result === 'string') return result.slice(0, 500);
      return null;
    }
    default:
      return null;
  }
}

function recordToMessage(record: SessionRecord, sessionId: string, index: number): ParsedMessage {
  const base = {
    id: `${sessionId}-${index}`,
    sessionId,
    type: record.type,
    timestamp: 'timestamp' in record && record.timestamp ? record.timestamp : new Date().toISOString(),
    parentUuid: null as string | null,
    model: null as string | null,
    toolName: null as string | null,
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheCreationTokens: 0,
    costUsd: 0,
    isError: false,
    contentPreview: extractContentPreview(record),
  };

  switch (record.type) {
    case 'user': {
      if ('uuid' in record) base.id = record.uuid;
      break;
    }
    case 'assistant': {
      if ('uuid' in record) base.id = record.uuid;
      base.model = record.message.model ?? null;
      const usage = record.message.usage;
      if (usage) {
        base.inputTokens = usage.input_tokens;
        base.outputTokens = usage.output_tokens;
        base.cacheReadTokens = usage.cache_read_input_tokens;
        base.cacheCreationTokens = usage.cache_creation_input_tokens;
        if (base.model) {
          const cost = calculateMessageCost(usage as TokenUsage, base.model);
          base.costUsd = cost.totalCost;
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
      break;
    }
  }

  return base;
}

async function run() {
  const input = workerData as WorkerInput;

  try {
    const { records } = await parseSessionFile(input.filePath);
    const summary = buildSessionSummary(input.sessionId, records);
    const messageRecords = records.filter((r) =>
      r.type === 'user' || r.type === 'assistant' || r.type === 'tool_use' || r.type === 'tool_result' || r.type === 'queue-operation',
    );
    const messages = messageRecords.map((r, i) => recordToMessage(r, input.sessionId, i));

    const output: WorkerOutput = {
      sessionId: input.sessionId,
      filePath: input.filePath,
      summary,
      messages,
    };

    parentPort?.postMessage(output);
  } catch (err) {
    const output: WorkerOutput = {
      sessionId: input.sessionId,
      filePath: input.filePath,
      summary: buildSessionSummary(input.sessionId, []),
      messages: [],
      error: err instanceof Error ? err.message : String(err),
    };
    parentPort?.postMessage(output);
  }
}

// Run when loaded as worker
if (parentPort) {
  run();
}
