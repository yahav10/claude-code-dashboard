import type { FastifyInstance } from 'fastify';
import type Database from 'better-sqlite3';
import { runInsights } from '@csi/insights-engine';
import type { SessionSummary } from '@csi/session-parser';

export function registerInsightsRoutes(app: FastifyInstance, db: Database.Database): void {
  app.get('/api/insights', async () => {
    // Load all session summaries from the database
    const rows = db.prepare(`
      SELECT
        s.id as sessionId,
        s.project_path as projectPath,
        s.git_branch as gitBranch,
        s.first_prompt as firstPrompt,
        s.message_count as messageCount,
        s.created_at as createdAt,
        s.modified_at as modifiedAt,
        s.duration_ms as durationMs,
        s.cli_version as cliVersion,
        s.permission_mode as permissionMode,
        s.slug as slug,
        COALESCE(st.total_input_tokens, 0) as totalInputTokens,
        COALESCE(st.total_output_tokens, 0) as totalOutputTokens,
        COALESCE(st.total_cache_read_tokens, 0) as totalCacheReadTokens,
        COALESCE(st.total_cache_creation_tokens, 0) as totalCacheCreationTokens,
        COALESCE(st.cache_hit_rate, 0) as cacheHitRate,
        COALESCE(st.total_cost_usd, 0) as totalCostUsd,
        COALESCE(st.tool_call_count, 0) as toolCallCount,
        COALESCE(st.error_count, 0) as errorCount,
        COALESCE(st.models_used, '[]') as modelsUsed,
        COALESCE(st.unique_tools, '[]') as uniqueTools,
        COALESCE(st.compaction_count, 0) as compactionCount,
        COALESCE(st.files_modified_count, 0) as filesModifiedCount,
        COALESCE(st.skills_used, '[]') as skillsUsed,
        COALESCE(st.thinking_block_count, 0) as thinkingBlockCount,
        COALESCE(st.image_count, 0) as imageCount
      FROM sessions s
      LEFT JOIN session_stats st ON s.id = st.session_id
    `).all() as Array<Record<string, unknown>>;

    const sessions: SessionSummary[] = rows.map((row) => ({
      sessionId: row.sessionId as string,
      projectPath: row.projectPath as string | null,
      gitBranch: row.gitBranch as string | null,
      firstPrompt: row.firstPrompt as string | null,
      messageCount: row.messageCount as number,
      createdAt: row.createdAt as string | null,
      modifiedAt: row.modifiedAt as string | null,
      durationMs: row.durationMs as number,
      totalInputTokens: row.totalInputTokens as number,
      totalOutputTokens: row.totalOutputTokens as number,
      totalCacheReadTokens: row.totalCacheReadTokens as number,
      totalCacheCreationTokens: row.totalCacheCreationTokens as number,
      cacheHitRate: row.cacheHitRate as number,
      totalCostUsd: row.totalCostUsd as number,
      toolCallCount: row.toolCallCount as number,
      errorCount: row.errorCount as number,
      modelsUsed: JSON.parse(row.modelsUsed as string),
      uniqueTools: JSON.parse(row.uniqueTools as string),
      cliVersion: (row.cliVersion as string) ?? null,
      permissionMode: (row.permissionMode as string) ?? null,
      slug: (row.slug as string) ?? null,
      compactionCount: row.compactionCount as number,
      filesModifiedCount: row.filesModifiedCount as number,
      skillsUsed: JSON.parse(row.skillsUsed as string),
      thinkingBlockCount: row.thinkingBlockCount as number,
      imageCount: row.imageCount as number,
    }));

    const insights = runInsights(sessions);
    return { insights };
  });
}
