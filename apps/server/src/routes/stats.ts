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
        SUM(m.cache_read_tokens) as totalCacheReadTokens,
        SUM(m.cost_usd) as totalCostUsd,
        SUM(CASE WHEN m.is_error = 1 THEN 1 ELSE 0 END) as errorCount,
        COUNT(DISTINCT m.session_id) as sessionCount
      FROM messages m
      WHERE m.model IS NOT NULL
      GROUP BY m.model
      ORDER BY totalCostUsd DESC
    `).all();

    const byDay = db.prepare(`
      SELECT
        DATE(m.timestamp) as date,
        m.model,
        COUNT(*) as messageCount,
        SUM(m.cost_usd) as costUsd
      FROM messages m
      WHERE m.model IS NOT NULL AND m.timestamp IS NOT NULL
      GROUP BY DATE(m.timestamp), m.model
      ORDER BY date ASC
    `).all();

    return { models: rows, byDay };
  });

  app.get('/api/stats/tools', async (request) => {
    const { days } = request.query as { days?: string };
    const daysNum = days ? parseInt(days, 10) : 0;
    const cutoff = daysNum > 0
      ? new Date(Date.now() - daysNum * 86400000).toISOString()
      : null;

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
        ${cutoff ? "AND m.timestamp >= ?" : ""}
      GROUP BY m.tool_name
      ORDER BY invocationCount DESC
    `).all(...(cutoff ? [cutoff] : []));

    return { tools: rows };
  });

  app.get('/api/stats/cache', async () => {
    const totals = db.prepare(`
      SELECT
        COALESCE(SUM(cache_read_tokens), 0) as totalCacheReadTokens,
        COALESCE(SUM(cache_creation_tokens), 0) as totalCacheCreationTokens,
        COALESCE(SUM(input_tokens), 0) as totalInputTokens,
        COALESCE(SUM(cost_usd), 0) as totalCostUsd
      FROM messages
      WHERE model IS NOT NULL
    `).get() as {
      totalCacheReadTokens: number;
      totalCacheCreationTokens: number;
      totalInputTokens: number;
      totalCostUsd: number;
    };

    const readable = totals.totalCacheReadTokens + totals.totalInputTokens;
    const cacheHitRate = readable > 0 ? totals.totalCacheReadTokens / readable : 0;

    // Cache reads cost ~10% of input price. Savings = cache_read * avg_input_cost * 0.9
    const totalTokens = totals.totalInputTokens + totals.totalCacheReadTokens;
    const avgCostPerToken = totalTokens > 0 ? totals.totalCostUsd / totalTokens : 0;
    const estimatedSavingsUsd = totals.totalCacheReadTokens * avgCostPerToken * 0.9;

    const byDay = db.prepare(`
      SELECT
        DATE(timestamp) as date,
        COALESCE(SUM(cache_read_tokens), 0) as cacheReadTokens,
        COALESCE(SUM(cache_creation_tokens), 0) as cacheCreationTokens,
        COALESCE(SUM(input_tokens), 0) as inputTokens
      FROM messages
      WHERE model IS NOT NULL AND timestamp IS NOT NULL
      GROUP BY DATE(timestamp)
      ORDER BY date ASC
      LIMIT 90
    `).all() as Array<{
      date: string;
      cacheReadTokens: number;
      cacheCreationTokens: number;
      inputTokens: number;
    }>;

    const byDayWithRate = byDay.map((d) => {
      const r = d.cacheReadTokens + d.inputTokens;
      return { ...d, hitRate: r > 0 ? d.cacheReadTokens / r : 0 };
    });

    const byModel = db.prepare(`
      SELECT
        model,
        COALESCE(SUM(cache_read_tokens), 0) as cacheReadTokens,
        COALESCE(SUM(cache_creation_tokens), 0) as cacheCreationTokens,
        COALESCE(SUM(input_tokens), 0) as inputTokens,
        COALESCE(SUM(cost_usd), 0) as costUsd
      FROM messages
      WHERE model IS NOT NULL
      GROUP BY model
      ORDER BY cacheReadTokens DESC
    `).all() as Array<{
      model: string;
      cacheReadTokens: number;
      cacheCreationTokens: number;
      inputTokens: number;
      costUsd: number;
    }>;

    const byModelWithRate = byModel.map((m) => {
      const r = m.cacheReadTokens + m.inputTokens;
      return { ...m, hitRate: r > 0 ? m.cacheReadTokens / r : 0 };
    });

    return {
      totalCacheReadTokens: totals.totalCacheReadTokens,
      totalCacheCreationTokens: totals.totalCacheCreationTokens,
      totalInputTokens: totals.totalInputTokens,
      cacheHitRate,
      estimatedSavingsUsd,
      byDay: byDayWithRate,
      byModel: byModelWithRate,
    };
  });

  app.get('/api/stats/skills', async (request) => {
    const { days } = request.query as { days?: string };
    const daysNum = days ? parseInt(days, 10) : 0;
    const cutoff = daysNum > 0
      ? new Date(Date.now() - daysNum * 86400000).toISOString()
      : null;
    const timeFilter = cutoff ? "AND m.timestamp >= ?" : "";
    const params = cutoff ? [cutoff] : [];

    const skills = db.prepare(`
      SELECT
        m.tool_name as name,
        COUNT(*) as invocationCount,
        COUNT(DISTINCT m.session_id) as sessionCount
      FROM messages m
      WHERE m.tool_name LIKE 'Skill(%' ${timeFilter}
      GROUP BY m.tool_name
      ORDER BY invocationCount DESC
    `).all(...params) as Array<{ name: string; invocationCount: number; sessionCount: number }>;

    // Clean "Skill(brainstorming)" → "brainstorming"
    const cleaned = skills.map((s) => ({
      ...s,
      name: s.name.replace(/^Skill\((.+)\)$/, '$1'),
    }));

    const subagents = db.prepare(`
      SELECT
        m.tool_name as name,
        COUNT(*) as invocationCount,
        COUNT(DISTINCT m.session_id) as sessionCount
      FROM messages m
      WHERE m.tool_name LIKE 'Task(%' ${timeFilter}
      GROUP BY m.tool_name
      ORDER BY invocationCount DESC
    `).all(...params) as Array<{ name: string; invocationCount: number; sessionCount: number }>;

    // Clean "Task(Explore)" → "Explore"
    const cleanedSubagents = subagents.map((s) => ({
      ...s,
      name: s.name.replace(/^Task\((.+)\)$/, '$1'),
    }));

    return { skills: cleaned, subagents: cleanedSubagents };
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
