import type Database from 'better-sqlite3';
import type { Statement } from 'better-sqlite3';

export interface SessionListQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
  model?: string;
  project?: string;
  dateFrom?: string;
  dateTo?: string;
  costMin?: number;
  costMax?: number;
}

const ALLOWED_SORT_COLUMNS: Record<string, string> = {
  createdAt: 's.created_at',
  modifiedAt: 's.modified_at',
  messageCount: 's.message_count',
  cost: 'st.total_cost_usd',
  duration: 's.duration_ms',
  tokens: 'st.total_input_tokens + st.total_output_tokens',
  errors: 'st.error_count',
};

export interface Queries {
  upsertSession: Statement;
  upsertMessage: Statement;
  upsertSessionStats: Statement;
  deleteSessionMessages: Statement;
  getSessionList: (query: SessionListQuery) => { items: Array<Record<string, unknown>>; total: number; page: number; limit: number };
  getSessionDetail: (sessionId: string) => { session: Record<string, unknown>; messages: unknown[] } | null;
  getOverviewStats: () => Record<string, unknown>;
  getFileMtime: (filePath: string) => number | null;
}

export function createQueries(db: Database.Database): Queries {
  const upsertSession = db.prepare(`
    INSERT INTO sessions (id, project_path, git_branch, first_prompt, message_count, created_at, modified_at, duration_ms, file_path, file_mtime, cli_version, permission_mode, slug)
    VALUES (@id, @project_path, @git_branch, @first_prompt, @message_count, @created_at, @modified_at, @duration_ms, @file_path, @file_mtime, @cli_version, @permission_mode, @slug)
    ON CONFLICT(id) DO UPDATE SET
      project_path = @project_path,
      git_branch = @git_branch,
      first_prompt = @first_prompt,
      message_count = @message_count,
      created_at = @created_at,
      modified_at = @modified_at,
      duration_ms = @duration_ms,
      file_path = @file_path,
      file_mtime = @file_mtime,
      cli_version = @cli_version,
      permission_mode = @permission_mode,
      slug = @slug
  `);

  const upsertMessage = db.prepare(`
    INSERT INTO messages (id, session_id, type, timestamp, parent_uuid, model, tool_name, input_tokens, output_tokens, cache_read_tokens, cache_creation_tokens, cost_usd, is_error, content_preview)
    VALUES (@id, @session_id, @type, @timestamp, @parent_uuid, @model, @tool_name, @input_tokens, @output_tokens, @cache_read_tokens, @cache_creation_tokens, @cost_usd, @is_error, @content_preview)
    ON CONFLICT(id) DO UPDATE SET
      type = @type,
      timestamp = @timestamp,
      model = @model,
      tool_name = @tool_name,
      input_tokens = @input_tokens,
      output_tokens = @output_tokens,
      cache_read_tokens = @cache_read_tokens,
      cache_creation_tokens = @cache_creation_tokens,
      cost_usd = @cost_usd,
      is_error = @is_error,
      content_preview = @content_preview
  `);

  const upsertSessionStats = db.prepare(`
    INSERT INTO session_stats (session_id, total_input_tokens, total_output_tokens, total_cache_read_tokens, total_cache_creation_tokens, cache_hit_rate, total_cost_usd, tool_call_count, error_count, models_used, unique_tools, compaction_count, files_modified_count, skills_used, thinking_block_count, image_count)
    VALUES (@session_id, @total_input_tokens, @total_output_tokens, @total_cache_read_tokens, @total_cache_creation_tokens, @cache_hit_rate, @total_cost_usd, @tool_call_count, @error_count, @models_used, @unique_tools, @compaction_count, @files_modified_count, @skills_used, @thinking_block_count, @image_count)
    ON CONFLICT(session_id) DO UPDATE SET
      total_input_tokens = @total_input_tokens,
      total_output_tokens = @total_output_tokens,
      total_cache_read_tokens = @total_cache_read_tokens,
      total_cache_creation_tokens = @total_cache_creation_tokens,
      cache_hit_rate = @cache_hit_rate,
      total_cost_usd = @total_cost_usd,
      tool_call_count = @tool_call_count,
      error_count = @error_count,
      models_used = @models_used,
      unique_tools = @unique_tools,
      compaction_count = @compaction_count,
      files_modified_count = @files_modified_count,
      skills_used = @skills_used,
      thinking_block_count = @thinking_block_count,
      image_count = @image_count
  `);

  const deleteSessionMessages = db.prepare(`DELETE FROM messages WHERE session_id = ?`);

  function getSessionList(query: SessionListQuery) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 50, 500);
    const offset = (page - 1) * limit;
    const sortCol = ALLOWED_SORT_COLUMNS[query.sort ?? 'modifiedAt'] ?? 's.modified_at';
    const order = query.order === 'asc' ? 'ASC' : 'DESC';

    const conditions: string[] = [];
    const params: Record<string, unknown> = {};

    if (query.search) {
      conditions.push(`(s.first_prompt LIKE @search OR s.project_path LIKE @search)`);
      params.search = `%${query.search}%`;
    }
    if (query.model) {
      conditions.push(`st.models_used LIKE @model`);
      params.model = `%${query.model}%`;
    }
    if (query.project) {
      conditions.push(`s.project_path LIKE @project`);
      params.project = `%${query.project}%`;
    }
    if (query.dateFrom) {
      conditions.push(`s.created_at >= @dateFrom`);
      params.dateFrom = query.dateFrom;
    }
    if (query.dateTo) {
      conditions.push(`s.created_at <= @dateTo`);
      params.dateTo = query.dateTo;
    }
    if (query.costMin !== undefined) {
      conditions.push(`st.total_cost_usd >= @costMin`);
      params.costMin = query.costMin;
    }
    if (query.costMax !== undefined) {
      conditions.push(`st.total_cost_usd <= @costMax`);
      params.costMax = query.costMax;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = db.prepare(`
      SELECT COUNT(*) as total FROM sessions s
      LEFT JOIN session_stats st ON s.id = st.session_id
      ${whereClause}
    `).get(params) as { total: number };

    const rows = db.prepare(`
      SELECT
        s.id,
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
      ${whereClause}
      ORDER BY ${sortCol} ${order}
      LIMIT @limit OFFSET @offset
    `).all({ ...params, limit, offset }) as Array<Record<string, unknown>>;

    return {
      items: rows.map((row) => ({
        ...row,
        modelsUsed: JSON.parse(row.modelsUsed as string),
        uniqueTools: JSON.parse(row.uniqueTools as string),
      })),
      total: countRow.total,
      page,
      limit,
    };
  }

  function getSessionDetail(sessionId: string) {
    const session = db.prepare(`
      SELECT s.*, st.total_input_tokens, st.total_output_tokens, st.total_cache_read_tokens,
        st.total_cache_creation_tokens, st.cache_hit_rate,
        st.total_cost_usd, st.tool_call_count, st.error_count, st.models_used, st.unique_tools,
        st.compaction_count, st.files_modified_count, st.skills_used,
        st.thinking_block_count, st.image_count
      FROM sessions s
      LEFT JOIN session_stats st ON s.id = st.session_id
      WHERE s.id = ?
    `).get(sessionId) as Record<string, unknown> | undefined;

    if (!session) return null;

    const messages = db.prepare(`
      SELECT * FROM messages WHERE session_id = ? ORDER BY timestamp ASC
    `).all(sessionId);

    return { session, messages };
  }

  function getOverviewStats() {
    const stats = db.prepare(`
      SELECT
        COUNT(*) as totalSessions,
        COALESCE(SUM(st.total_cost_usd), 0) as totalCostUsd,
        COALESCE(SUM(st.total_input_tokens), 0) as totalInputTokens,
        COALESCE(SUM(st.total_output_tokens), 0) as totalOutputTokens,
        COALESCE(AVG(st.total_cost_usd), 0) as avgCostPerSession
      FROM sessions s
      LEFT JOIN session_stats st ON s.id = st.session_id
    `).get() as Record<string, number>;

    const dailyActivity = db.prepare(`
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
      LIMIT 90
    `).all() as Array<Record<string, unknown>>;

    return { ...stats, activeSessions: 0, dailyActivity };
  }

  function getFileMtime(filePath: string): number | null {
    const row = db.prepare(`SELECT file_mtime FROM sessions WHERE file_path = ? LIMIT 1`).get(filePath) as { file_mtime: number } | undefined;
    return row?.file_mtime ?? null;
  }

  return {
    upsertSession,
    upsertMessage,
    upsertSessionStats,
    deleteSessionMessages,
    getSessionList,
    getSessionDetail,
    getOverviewStats,
    getFileMtime,
  };
}
