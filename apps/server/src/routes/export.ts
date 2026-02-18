import type { FastifyInstance } from 'fastify';
import type Database from 'better-sqlite3';

export function registerExportRoutes(app: FastifyInstance, db: Database.Database): void {
  app.get('/api/export/csv', async (_request, reply) => {
    const rows = db.prepare(`
      SELECT
        s.id,
        s.project_path,
        s.git_branch,
        s.first_prompt,
        s.message_count,
        s.created_at,
        s.modified_at,
        s.duration_ms,
        COALESCE(st.total_input_tokens, 0) as total_input_tokens,
        COALESCE(st.total_output_tokens, 0) as total_output_tokens,
        COALESCE(st.total_cache_read_tokens, 0) as total_cache_read_tokens,
        COALESCE(st.total_cost_usd, 0) as total_cost_usd,
        COALESCE(st.tool_call_count, 0) as tool_call_count,
        COALESCE(st.error_count, 0) as error_count,
        COALESCE(st.models_used, '[]') as models_used,
        COALESCE(st.unique_tools, '[]') as unique_tools
      FROM sessions s
      LEFT JOIN session_stats st ON s.id = st.session_id
      ORDER BY s.created_at DESC
    `).all() as Array<Record<string, unknown>>;

    if (rows.length === 0) {
      reply.header('Content-Type', 'text/csv');
      reply.header('Content-Disposition', 'attachment; filename="sessions.csv"');
      return '';
    }

    const headers = Object.keys(rows[0]);
    const csvLines = [headers.join(',')];

    for (const row of rows) {
      const values = headers.map((h) => {
        const val = row[h];
        if (val === null || val === undefined) return '';
        const str = String(val);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      });
      csvLines.push(values.join(','));
    }

    reply.header('Content-Type', 'text/csv');
    reply.header('Content-Disposition', 'attachment; filename="sessions.csv"');
    return csvLines.join('\n');
  });

  app.get('/api/export/json', async (_request, reply) => {
    const sessions = db.prepare(`
      SELECT
        s.*,
        st.total_input_tokens, st.total_output_tokens, st.total_cache_read_tokens,
        st.total_cost_usd, st.tool_call_count, st.error_count, st.models_used, st.unique_tools
      FROM sessions s
      LEFT JOIN session_stats st ON s.id = st.session_id
      ORDER BY s.created_at DESC
    `).all();

    reply.header('Content-Type', 'application/json');
    reply.header('Content-Disposition', 'attachment; filename="sessions.json"');
    return { exportedAt: new Date().toISOString(), sessions };
  });

  app.get('/api/export/anonymized', async (_request, reply) => {
    const sessions = db.prepare(`
      SELECT
        s.id,
        s.message_count,
        s.duration_ms,
        COALESCE(st.total_input_tokens, 0) as total_input_tokens,
        COALESCE(st.total_output_tokens, 0) as total_output_tokens,
        COALESCE(st.total_cache_read_tokens, 0) as total_cache_read_tokens,
        COALESCE(st.total_cost_usd, 0) as total_cost_usd,
        COALESCE(st.tool_call_count, 0) as tool_call_count,
        COALESCE(st.error_count, 0) as error_count,
        COALESCE(st.models_used, '[]') as models_used,
        COALESCE(st.unique_tools, '[]') as unique_tools
      FROM sessions s
      LEFT JOIN session_stats st ON s.id = st.session_id
      ORDER BY s.created_at DESC
    `).all();

    reply.header('Content-Type', 'application/json');
    reply.header('Content-Disposition', 'attachment; filename="sessions-anonymized.json"');
    return {
      exportedAt: new Date().toISOString(),
      note: 'Anonymized export: project paths, prompts, branch names, and file paths removed',
      sessions,
    };
  });
}
