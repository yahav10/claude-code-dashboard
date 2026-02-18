import type { FastifyInstance } from 'fastify';
import type { Queries } from '../db/queries.js';
import type Database from 'better-sqlite3';

export function registerStatsRoutes(app: FastifyInstance, queries: Queries, db: Database.Database): void {
  app.get('/api/stats/overview', async () => {
    return queries.getOverviewStats();
  });

  app.get('/api/stats/daily', async (request) => {
    const query = request.query as Record<string, string | undefined>;
    const days = query.days ? parseInt(query.days, 10) : 90;

    const rows = db.prepare(`
      SELECT
        DATE(s.created_at) as date,
        COUNT(*) as sessionCount,
        SUM(s.message_count) as messageCount,
        COALESCE(SUM(st.total_cost_usd), 0) as costUsd,
        COALESCE(SUM(st.total_input_tokens + st.total_output_tokens), 0) as tokenCount
      FROM sessions s
      LEFT JOIN session_stats st ON s.id = st.session_id
      WHERE s.created_at IS NOT NULL
      GROUP BY DATE(s.created_at)
      ORDER BY date DESC
      LIMIT ?
    `).all(days);

    return { daily: rows };
  });

  app.get('/api/stats/models', async () => {
    const rows = db.prepare(`
      SELECT
        m.model,
        COUNT(*) as messageCount,
        SUM(m.input_tokens) as totalInputTokens,
        SUM(m.output_tokens) as totalOutputTokens,
        SUM(m.cost_usd) as totalCostUsd
      FROM messages m
      WHERE m.model IS NOT NULL
      GROUP BY m.model
      ORDER BY totalCostUsd DESC
    `).all();

    return { models: rows };
  });

  app.get('/api/stats/tools', async () => {
    const rows = db.prepare(`
      SELECT
        m.tool_name as name,
        COUNT(*) as invocationCount,
        SUM(CASE WHEN m.is_error = 1 THEN 1 ELSE 0 END) as errorCount,
        CASE
          WHEN COUNT(*) > 0 THEN CAST(SUM(CASE WHEN m.is_error = 1 THEN 1 ELSE 0 END) AS REAL) / COUNT(*)
          ELSE 0
        END as errorRate,
        AVG(m.input_tokens + m.output_tokens) as avgTokens
      FROM messages m
      WHERE m.tool_name IS NOT NULL AND m.type IN ('tool_use', 'tool_result')
      GROUP BY m.tool_name
      ORDER BY invocationCount DESC
    `).all();

    return { tools: rows };
  });

  app.get('/api/stats/costs', async () => {
    const byModel = db.prepare(`
      SELECT
        m.model,
        SUM(CASE WHEN m.input_tokens > 0 THEN m.cost_usd * (CAST(m.input_tokens AS REAL) / NULLIF(m.input_tokens + m.output_tokens, 0)) ELSE 0 END) as inputCost,
        SUM(CASE WHEN m.output_tokens > 0 THEN m.cost_usd * (CAST(m.output_tokens AS REAL) / NULLIF(m.input_tokens + m.output_tokens, 0)) ELSE 0 END) as outputCost,
        SUM(m.cost_usd) as totalCost
      FROM messages m
      WHERE m.model IS NOT NULL
      GROUP BY m.model
      ORDER BY totalCost DESC
    `).all();

    const byDay = db.prepare(`
      SELECT
        DATE(m.timestamp) as date,
        SUM(m.cost_usd) as costUsd
      FROM messages m
      WHERE m.timestamp IS NOT NULL
      GROUP BY DATE(m.timestamp)
      ORDER BY date DESC
      LIMIT 90
    `).all() as Array<{ date: string; costUsd: number }>;

    // Simple 30-day forecast: avg daily cost * 30
    let forecast30d: number | null = null;
    if (byDay.length >= 7) {
      const recent7 = byDay.slice(0, 7);
      const avgDaily = recent7.reduce((sum, d) => sum + d.costUsd, 0) / recent7.length;
      forecast30d = avgDaily * 30;
    }

    const totalCostRow = db.prepare(`
      SELECT COALESCE(SUM(total_cost_usd), 0) as total FROM session_stats
    `).get() as { total: number };

    return {
      totalCostUsd: totalCostRow.total,
      byModel,
      byDay,
      forecast30d,
    };
  });
}
