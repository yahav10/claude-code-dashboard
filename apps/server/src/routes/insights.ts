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
        COALESCE(st.total_input_tokens, 0) as totalInputTokens,
        COALESCE(st.total_output_tokens, 0) as totalOutputTokens,
        COALESCE(st.total_cache_read_tokens, 0) as totalCacheReadTokens,
        COALESCE(st.total_cost_usd, 0) as totalCostUsd,
        COALESCE(st.tool_call_count, 0) as toolCallCount,
        COALESCE(st.error_count, 0) as errorCount,
        COALESCE(st.models_used, '[]') as modelsUsed,
        COALESCE(st.unique_tools, '[]') as uniqueTools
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
      totalCostUsd: row.totalCostUsd as number,
      toolCallCount: row.toolCallCount as number,
      errorCount: row.errorCount as number,
      modelsUsed: JSON.parse(row.modelsUsed as string),
      uniqueTools: JSON.parse(row.uniqueTools as string),
    }));

    const insights = runInsights(sessions);
    return { insights };
  });
}
