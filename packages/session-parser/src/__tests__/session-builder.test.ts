import { describe, it, expect } from 'vitest';
import { buildSessionSummary } from '../session-builder';
import { parseSessionFile } from '../jsonl-reader';
import { resolve } from 'path';

const FIXTURES_DIR = resolve(__dirname, '../../../../tests/fixtures/sessions');

describe('buildSessionSummary', () => {
  it('computes correct summary for simple session', async () => {
    const { records } = await parseSessionFile(resolve(FIXTURES_DIR, 'simple-session.jsonl'));
    const summary = buildSessionSummary('sess-001', records);

    expect(summary.sessionId).toBe('sess-001');
    expect(summary.messageCount).toBeGreaterThan(0);
    expect(summary.durationMs).toBeGreaterThan(0);
    expect(summary.totalInputTokens).toBeGreaterThan(0);
    expect(summary.totalOutputTokens).toBeGreaterThan(0);
    expect(summary.totalCostUsd).toBeGreaterThan(0);
  });

  it('counts unique tools correctly', async () => {
    const { records } = await parseSessionFile(resolve(FIXTURES_DIR, 'simple-session.jsonl'));
    const summary = buildSessionSummary('sess-001', records);

    expect(summary.uniqueTools).toContain('Read');
    expect(summary.uniqueTools).toContain('Edit');
  });

  it('counts errors correctly', async () => {
    const { records } = await parseSessionFile(resolve(FIXTURES_DIR, 'simple-session.jsonl'));
    const summary = buildSessionSummary('sess-001', records);

    // simple-session has 1 error (the last tool_result)
    expect(summary.errorCount).toBe(1);
  });

  it('tracks models used', async () => {
    const { records } = await parseSessionFile(resolve(FIXTURES_DIR, 'multi-tool-session.jsonl'));
    const summary = buildSessionSummary('sess-002', records);

    expect(summary.modelsUsed).toContain('claude-opus-4-6');
    expect(summary.modelsUsed).toContain('claude-sonnet-4-5-20250929');
  });

  it('computes correct tool call count', async () => {
    const { records } = await parseSessionFile(resolve(FIXTURES_DIR, 'multi-tool-session.jsonl'));
    const summary = buildSessionSummary('sess-002', records);

    // multi-tool has many tool_use records
    expect(summary.toolCallCount).toBeGreaterThanOrEqual(9);
  });

  it('handles empty records', () => {
    const summary = buildSessionSummary('empty', []);
    expect(summary.messageCount).toBe(0);
    expect(summary.durationMs).toBe(0);
    expect(summary.totalCostUsd).toBe(0);
  });
});
