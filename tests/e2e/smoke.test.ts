import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createRequire } from 'module';
import { resolve } from 'path';
import type { FastifyInstance } from 'fastify';
import type Database from 'better-sqlite3';

const require = createRequire(import.meta.url);
const BetterSqlite3 = require('better-sqlite3');

const FIXTURES_DIR = resolve(__dirname, '../fixtures/sessions');

let app: FastifyInstance;
let db: Database.Database;
let baseUrl: string;

beforeAll(async () => {
  // 1. Create an in-memory database and initialize the schema
  db = new BetterSqlite3(':memory:');
  const { initializeSchema } = await import('@csi/server/src/db/schema.js');
  initializeSchema(db);

  // 2. Scan the fixtures directory and index the session files
  const { scanDirectory } = await import('@csi/server/src/services/scanner.js');
  const { createQueries } = await import('@csi/server/src/db/queries.js');
  const { parseSessionFile, buildSessionSummary } = await import('@csi/session-parser');
  const { calculateMessageCost } = await import('@csi/cost-engine');

  const files = scanDirectory(FIXTURES_DIR);
  const queries = createQueries(db);

  for (const file of files) {
    const { records } = await parseSessionFile(file.path);
    const summary = buildSessionSummary(file.sessionId, records);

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
      cli_version: summary.cliVersion ?? null,
      permission_mode: summary.permissionMode ?? null,
      slug: summary.slug ?? null,
    });

    // Insert messages
    queries.deleteSessionMessages.run(summary.sessionId);

    const messages = records.map((record, index) => {
      const base = {
        id: `${file.sessionId}-${index}`,
        sessionId: file.sessionId,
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
        contentPreview: null as string | null,
      };

      if (record.type === 'assistant' && 'message' in record) {
        const msg = record.message as Record<string, unknown>;
        base.model = (msg.model as string) ?? null;
        const usage = msg.usage as { input_tokens: number; output_tokens: number; cache_read_input_tokens: number; cache_creation_input_tokens: number } | undefined;
        if (usage && base.model) {
          base.inputTokens = usage.input_tokens;
          base.outputTokens = usage.output_tokens;
          base.cacheReadTokens = usage.cache_read_input_tokens;
          base.cacheCreationTokens = usage.cache_creation_input_tokens;
          const cost = calculateMessageCost(usage, base.model);
          base.costUsd = cost.totalCost;
        }
      }

      if (record.type === 'tool_use' && 'toolName' in record) {
        base.toolName = (record as { toolName?: string }).toolName ?? null;
      }

      if (record.type === 'tool_result' && 'toolName' in record) {
        base.toolName = (record as { toolName?: string }).toolName ?? null;
        base.isError = (record as { isError?: boolean }).isError ?? false;
        if ('parentUuid' in record) {
          base.parentUuid = (record as { parentUuid?: string }).parentUuid ?? null;
        }
      }

      if ('uuid' in record) {
        base.id = (record as { uuid: string }).uuid;
      }

      return base;
    });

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
      total_cache_creation_tokens: summary.totalCacheCreationTokens ?? 0,
      cache_hit_rate: summary.cacheHitRate ?? 0,
      total_cost_usd: summary.totalCostUsd,
      tool_call_count: summary.toolCallCount,
      error_count: summary.errorCount,
      models_used: JSON.stringify(summary.modelsUsed),
      unique_tools: JSON.stringify(summary.uniqueTools),
      compaction_count: summary.compactionCount ?? 0,
      files_modified_count: summary.filesModifiedCount ?? 0,
      skills_used: JSON.stringify(summary.skillsUsed ?? []),
      thinking_block_count: summary.thinkingBlockCount ?? 0,
      image_count: summary.imageCount ?? 0,
    });
  }

  // 3. Build the Fastify app with the populated database
  const { buildApp } = await import('@csi/server/src/app.js');
  app = buildApp({ db, logger: false });

  // 4. Start on a random available port bound to localhost
  await app.listen({ port: 0, host: '127.0.0.1' });
  const address = app.addresses()[0];
  baseUrl = `http://${address.address}:${address.port}`;
});

afterAll(async () => {
  if (app) {
    await app.close();
  }
  if (db) {
    db.close();
  }
});

describe('E2E smoke tests', () => {
  it('GET /api/health returns 200 with ok status', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(typeof body.sessions).toBe('number');
    expect(body.sessions).toBeGreaterThanOrEqual(0);
  });

  it('GET /api/sessions returns paginated list', async () => {
    const res = await fetch(`${baseUrl}/api/sessions`);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(Array.isArray(body.items)).toBe(true);
    expect(typeof body.total).toBe('number');
  });

  it('GET /api/stats/overview returns valid stats', async () => {
    const res = await fetch(`${baseUrl}/api/stats/overview`);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(typeof body.totalSessions).toBe('number');
  });

  it('server is bound to 127.0.0.1', () => {
    const addresses = app.addresses();
    expect(addresses.length).toBeGreaterThan(0);
    expect(addresses[0].address).toBe('127.0.0.1');
  });
});
