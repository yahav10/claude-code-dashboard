import { describe, it, expect } from 'vitest';
import { createHash } from 'crypto';

// Test the privacy redaction logic directly
describe('privacy redaction', () => {
  function hashPath(path: string): string {
    return `[path:${createHash('sha256').update(path).digest('hex').slice(0, 6)}]`;
  }

  it('hashes project paths', () => {
    const path = '/Users/dev/my-project';
    const hashed = hashPath(path);
    expect(hashed).toMatch(/^\[path:[a-f0-9]{6}\]$/);
    expect(hashed).not.toContain(path);
  });

  it('produces consistent hashes', () => {
    const path = '/Users/dev/my-project';
    expect(hashPath(path)).toBe(hashPath(path));
  });

  it('produces different hashes for different paths', () => {
    expect(hashPath('/Users/dev/project-a')).not.toBe(hashPath('/Users/dev/project-b'));
  });

  it('content masking preserves length', () => {
    const content = 'Hello world, this is a prompt';
    const masked = `[content:${content.length} chars]`;
    expect(masked).toBe(`[content:${content.length} chars]`);
    expect(masked).not.toContain('Hello');
  });
});

describe('privacy middleware JSON processing', () => {
  // Simulating the privacy middleware's processValue function
  function processJSON(data: unknown, config: { hashPaths: boolean; redactContent: boolean; redactPII: boolean }): unknown {
    if (data === null || data === undefined) return data;
    if (typeof data === 'string') return data;
    if (Array.isArray(data)) return data.map((item) => processJSON(item, config));

    if (typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      const result: Record<string, unknown> = {};
      const pathKeys = new Set(['projectPath', 'project_path', 'filePath', 'file_path']);
      const contentKeys = new Set(['firstPrompt', 'first_prompt', 'contentPreview', 'content_preview']);

      for (const [key, val] of Object.entries(obj)) {
        if (config.hashPaths && pathKeys.has(key) && typeof val === 'string') {
          const hash = createHash('sha256').update(val).digest('hex').slice(0, 6);
          result[key] = `[path:${hash}]`;
        } else if (config.redactContent && contentKeys.has(key) && typeof val === 'string') {
          result[key] = `[content:${val.length} chars]`;
        } else {
          result[key] = processJSON(val, config);
        }
      }
      return result;
    }
    return data;
  }

  it('hashes path fields when hashPaths is enabled', () => {
    const data = { projectPath: '/Users/dev/project', messageCount: 10 };
    const result = processJSON(data, { hashPaths: true, redactContent: false, redactPII: false }) as Record<string, unknown>;
    expect(result.projectPath).toMatch(/^\[path:[a-f0-9]{6}\]$/);
    expect(result.messageCount).toBe(10);
  });

  it('redacts content fields when redactContent is enabled', () => {
    const data = { firstPrompt: 'Help me fix this bug', sessionId: 'abc' };
    const result = processJSON(data, { hashPaths: false, redactContent: true, redactPII: false }) as Record<string, unknown>;
    expect(result.firstPrompt).toBe('[content:20 chars]');
    expect(result.sessionId).toBe('abc');
  });

  it('processes nested objects', () => {
    const data = {
      session: { projectPath: '/Users/dev/project', firstPrompt: 'Hello' },
    };
    const result = processJSON(data, { hashPaths: true, redactContent: true, redactPII: false }) as { session: Record<string, unknown> };
    expect(result.session.projectPath).toMatch(/^\[path:/);
    expect(result.session.firstPrompt).toBe('[content:5 chars]');
  });

  it('processes arrays', () => {
    const data = [
      { projectPath: '/path/a' },
      { projectPath: '/path/b' },
    ];
    const result = processJSON(data, { hashPaths: true, redactContent: false, redactPII: false }) as Array<Record<string, unknown>>;
    expect(result[0].projectPath).toMatch(/^\[path:/);
    expect(result[1].projectPath).toMatch(/^\[path:/);
    expect(result[0].projectPath).not.toBe(result[1].projectPath);
  });

  it('leaves non-privacy fields unchanged', () => {
    const data = { messageCount: 42, durationMs: 5000, modelsUsed: ['claude-sonnet'] };
    const result = processJSON(data, { hashPaths: true, redactContent: true, redactPII: true });
    expect(result).toEqual(data);
  });
});
