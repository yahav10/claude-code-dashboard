import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'module';
import { resolve } from 'path';
import { mkdirSync, cpSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { randomUUID } from 'crypto';
import type Database from 'better-sqlite3';
import { initializeSchema } from '../db/schema';
import { createQueries } from '../db/queries';
import { scanDirectory } from '../services/scanner';

const require = createRequire(import.meta.url);
const BetterSqlite3 = require('better-sqlite3');

const FIXTURES_DIR = resolve(__dirname, '../../../../tests/fixtures/sessions');

describe('scanner', () => {
  it('finds JSONL files in a directory', () => {
    const files = scanDirectory(FIXTURES_DIR);
    expect(files.length).toBeGreaterThanOrEqual(2);
    expect(files.every((f) => f.path.endsWith('.jsonl'))).toBe(true);
    expect(files.every((f) => f.mtime > 0)).toBe(true);
    expect(files.every((f) => f.sessionId.length > 0)).toBe(true);
  });

  it('extracts session IDs from filenames', () => {
    const files = scanDirectory(FIXTURES_DIR);
    const ids = files.map((f) => f.sessionId);
    expect(ids).toContain('simple-session');
    expect(ids).toContain('multi-tool-session');
  });
});

describe('indexer integration', () => {
  let db: Database.Database;
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = resolve(tmpdir(), `csi-test-${randomUUID()}`);
    mkdirSync(tmpDir, { recursive: true });
    db = new BetterSqlite3(':memory:');
    initializeSchema(db);
  });

  afterEach(() => {
    db.close();
    try { rmSync(tmpDir, { recursive: true }); } catch { /* ignore */ }
  });

  it('indexes session files into SQLite', async () => {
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

    // Verify session list query works
    const result = queries.getSessionList({});
    expect(result.total).toBe(2);
    expect(result.items.length).toBe(2);

    // Verify overview stats
    const stats = queries.getOverviewStats();
    expect(stats.totalSessions).toBe(2);
  });

  it('skips files with unchanged mtime', async () => {
    const { parseSessionFile, buildSessionSummary } = await import('@csi/session-parser');
    const files = scanDirectory(FIXTURES_DIR);
    const queries = createQueries(db);

    // Index first file
    const file = files[0];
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

    // Check mtime returns the stored value
    const storedMtime = queries.getFileMtime(file.path);
    expect(storedMtime).toBe(file.mtime);
  });

  it('getSessionDetail returns session with messages', async () => {
    const { parseSessionFile, buildSessionSummary } = await import('@csi/session-parser');
    const files = scanDirectory(FIXTURES_DIR);
    const queries = createQueries(db);

    const file = files[0];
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

    // Insert some messages
    for (let i = 0; i < 3; i++) {
      queries.upsertMessage.run({
        id: `${file.sessionId}-msg-${i}`,
        session_id: file.sessionId,
        type: 'user',
        timestamp: new Date().toISOString(),
        parent_uuid: null,
        model: null,
        tool_name: null,
        input_tokens: 0,
        output_tokens: 0,
        cache_read_tokens: 0,
        cache_creation_tokens: 0,
        cost_usd: 0,
        is_error: 0,
        content_preview: `Test message ${i}`,
      });
    }

    const detail = queries.getSessionDetail(file.sessionId);
    expect(detail).not.toBeNull();
    expect(detail!.messages.length).toBe(3);
  });
});
