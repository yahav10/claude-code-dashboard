import { createRequire } from 'module';
import { mkdirSync } from 'fs';
import { resolve } from 'path';
import { homedir } from 'os';
import { initializeSchema } from './schema.js';
import type Database from 'better-sqlite3';

const require = createRequire(import.meta.url);

let _db: Database.Database | null = null;

export function getDbPath(): string {
  const cacheDir = resolve(homedir(), '.cache', 'claude-session-intelligence');
  mkdirSync(cacheDir, { recursive: true });
  return resolve(cacheDir, 'index.db');
}

export function getDatabase(dbPath?: string): Database.Database {
  if (_db) return _db;

  const BetterSqlite3 = require('better-sqlite3');
  const path = dbPath ?? getDbPath();
  _db = new BetterSqlite3(path) as Database.Database;
  initializeSchema(_db);

  return _db;
}

export function closeDatabase(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}
