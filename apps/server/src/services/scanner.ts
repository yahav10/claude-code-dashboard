import { readdirSync, statSync, realpathSync } from 'fs';
import { resolve, join, basename } from 'path';
import { homedir } from 'os';

export interface ScannedFile {
  path: string;
  mtime: number;
  sessionId: string;
}

const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB

export function getClaudeSessionsDir(): string {
  return resolve(homedir(), '.claude', 'projects');
}

function isWithinHome(targetPath: string): boolean {
  const home = homedir();
  const resolved = realpathSync(targetPath);
  return resolved.startsWith(home);
}

function isJsonlFile(name: string): boolean {
  return name.endsWith('.jsonl');
}

function extractSessionId(filePath: string): string {
  const name = basename(filePath, '.jsonl');
  return name;
}

export function scanDirectory(dir: string): ScannedFile[] {
  if (!isWithinHome(dir)) {
    throw new Error(`Refusing to scan outside home directory: ${dir}`);
  }

  const results: ScannedFile[] = [];

  function walk(currentDir: string, depth: number): void {
    if (depth > 10) return; // prevent infinite recursion

    let entries: string[];
    try {
      entries = readdirSync(currentDir);
    } catch {
      return; // skip inaccessible directories
    }

    for (const entry of entries) {
      if (entry.startsWith('.') && entry !== '.claude') continue;

      const fullPath = join(currentDir, entry);
      let stat;
      try {
        stat = statSync(fullPath);
      } catch {
        continue; // skip broken symlinks or permission errors
      }

      if (stat.isDirectory()) {
        walk(fullPath, depth + 1);
      } else if (stat.isFile() && isJsonlFile(entry)) {
        if (stat.size > MAX_FILE_SIZE) continue;
        if (stat.size === 0) continue;

        results.push({
          path: fullPath,
          mtime: stat.mtimeMs,
          sessionId: extractSessionId(fullPath),
        });
      }
    }
  }

  walk(dir, 0);
  return results;
}

export function scanClaudeSessions(): ScannedFile[] {
  const dir = getClaudeSessionsDir();
  try {
    statSync(dir);
  } catch {
    return []; // ~/.claude/projects doesn't exist yet
  }
  return scanDirectory(dir);
}
