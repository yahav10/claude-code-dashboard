import type Database from 'better-sqlite3';

export function initializeSchema(db: Database.Database): void {
  db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 5000');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      project_path TEXT,
      git_branch TEXT,
      first_prompt TEXT,
      message_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT,
      modified_at TEXT,
      duration_ms INTEGER NOT NULL DEFAULT 0,
      file_path TEXT NOT NULL,
      file_mtime INTEGER NOT NULL DEFAULT 0,
      cli_version TEXT,
      permission_mode TEXT,
      slug TEXT
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      parent_uuid TEXT,
      model TEXT,
      tool_name TEXT,
      input_tokens INTEGER NOT NULL DEFAULT 0,
      output_tokens INTEGER NOT NULL DEFAULT 0,
      cache_read_tokens INTEGER NOT NULL DEFAULT 0,
      cache_creation_tokens INTEGER NOT NULL DEFAULT 0,
      cost_usd REAL NOT NULL DEFAULT 0,
      is_error INTEGER NOT NULL DEFAULT 0,
      content_preview TEXT
    );

    CREATE TABLE IF NOT EXISTS session_stats (
      session_id TEXT PRIMARY KEY REFERENCES sessions(id) ON DELETE CASCADE,
      total_input_tokens INTEGER NOT NULL DEFAULT 0,
      total_output_tokens INTEGER NOT NULL DEFAULT 0,
      total_cache_read_tokens INTEGER NOT NULL DEFAULT 0,
      total_cache_creation_tokens INTEGER NOT NULL DEFAULT 0,
      cache_hit_rate REAL NOT NULL DEFAULT 0,
      total_cost_usd REAL NOT NULL DEFAULT 0,
      tool_call_count INTEGER NOT NULL DEFAULT 0,
      error_count INTEGER NOT NULL DEFAULT 0,
      models_used TEXT NOT NULL DEFAULT '[]',
      unique_tools TEXT NOT NULL DEFAULT '[]',
      compaction_count INTEGER NOT NULL DEFAULT 0,
      files_modified_count INTEGER NOT NULL DEFAULT 0,
      skills_used TEXT NOT NULL DEFAULT '[]',
      thinking_block_count INTEGER NOT NULL DEFAULT 0,
      image_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON sessions(created_at);
    CREATE INDEX IF NOT EXISTS idx_sessions_project_path ON sessions(project_path);
    CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id);
    CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);
  `);

  // Migrate existing databases: add columns if they don't exist
  migrateSchema(db);
}

function migrateSchema(db: Database.Database): void {
  const addColumnIfMissing = (table: string, column: string, definition: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
    if (!cols.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  };

  // sessions table migrations
  addColumnIfMissing('sessions', 'cli_version', 'TEXT');
  addColumnIfMissing('sessions', 'permission_mode', 'TEXT');
  addColumnIfMissing('sessions', 'slug', 'TEXT');

  // session_stats table migrations
  addColumnIfMissing('session_stats', 'total_cache_creation_tokens', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('session_stats', 'cache_hit_rate', 'REAL NOT NULL DEFAULT 0');
  addColumnIfMissing('session_stats', 'compaction_count', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('session_stats', 'files_modified_count', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('session_stats', 'skills_used', "TEXT NOT NULL DEFAULT '[]'");
  addColumnIfMissing('session_stats', 'thinking_block_count', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('session_stats', 'image_count', 'INTEGER NOT NULL DEFAULT 0');
}
