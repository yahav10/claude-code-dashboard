import { describe, it, expect } from 'vitest';
import { parseSessionFile } from '../jsonl-reader';
import { resolve } from 'path';

const FIXTURES_DIR = resolve(__dirname, '../../../../tests/fixtures/sessions');

describe('parseSessionFile', () => {
  it('parses a simple session JSONL file', async () => {
    const result = await parseSessionFile(resolve(FIXTURES_DIR, 'simple-session.jsonl'));
    expect(result.records.length).toBeGreaterThan(0);
    expect(result.totalLines).toBe(12);
  });

  it('correctly identifies record types', async () => {
    const result = await parseSessionFile(resolve(FIXTURES_DIR, 'simple-session.jsonl'));
    const types = result.records.map((r) => r.type);
    expect(types).toContain('user');
    expect(types).toContain('assistant');
    expect(types).toContain('tool_use');
    expect(types).toContain('tool_result');
    expect(types).toContain('queue-operation');
  });

  it('counts skipped lines for malformed content', async () => {
    const result = await parseSessionFile(resolve(FIXTURES_DIR, 'simple-session.jsonl'));
    // All lines in simple-session are valid
    expect(result.skippedLines).toBe(0);
  });

  it('parses multi-tool session with many records', async () => {
    const result = await parseSessionFile(resolve(FIXTURES_DIR, 'multi-tool-session.jsonl'));
    expect(result.records.length).toBeGreaterThan(20);
    expect(result.totalLines).toBe(31);
  });

  it('handles non-existent file gracefully', async () => {
    await expect(
      parseSessionFile(resolve(FIXTURES_DIR, 'nonexistent.jsonl'))
    ).rejects.toThrow();
  });
});
