import { describe, it, expect } from 'vitest';
import { runInsights } from '../engine';
import type { SessionSummary } from '@csi/session-parser';

function makeSession(overrides: Partial<SessionSummary> = {}): SessionSummary {
  return {
    sessionId: 'test-session',
    projectPath: '/test/project',
    gitBranch: 'main',
    firstPrompt: 'Test prompt',
    messageCount: 10,
    createdAt: '2026-02-15T10:00:00.000Z',
    modifiedAt: '2026-02-15T10:30:00.000Z',
    durationMs: 30 * 60 * 1000,
    totalInputTokens: 5000,
    totalOutputTokens: 2000,
    totalCacheReadTokens: 3000,
    totalCostUsd: 0.05,
    toolCallCount: 5,
    errorCount: 0,
    modelsUsed: ['claude-sonnet-4-5-20250929'],
    uniqueTools: ['Read', 'Edit'],
    cliVersion: null,
    permissionMode: null,
    slug: null,
    totalCacheCreationTokens: 0,
    cacheHitRate: 0,
    compactionCount: 0,
    filesModifiedCount: 0,
    skillsUsed: [],
    thinkingBlockCount: 0,
    imageCount: 0,
    ...overrides,
  };
}

describe('runInsights', () => {
  it('returns insights sorted by severity (critical first)', () => {
    const sessions = [
      makeSession({ sessionId: 's1', errorCount: 5, toolCallCount: 8 }),
      makeSession({ sessionId: 's2', totalCostUsd: 5.0 }),
    ];
    const allSessions = [
      ...sessions,
      makeSession({ sessionId: 's3', totalCostUsd: 0.05 }),
      makeSession({ sessionId: 's4', totalCostUsd: 0.05 }),
    ];
    const insights = runInsights(allSessions);
    expect(insights.length).toBeGreaterThan(0);
    const severityOrder = { critical: 0, warning: 1, info: 2 };
    for (let i = 1; i < insights.length; i++) {
      expect(severityOrder[insights[i].severity]).toBeGreaterThanOrEqual(
        severityOrder[insights[i - 1].severity]
      );
    }
  });

  it('handles empty session array', () => {
    const insights = runInsights([]);
    expect(insights).toHaveLength(0);
  });

  it('produces unique insight IDs', () => {
    const sessions = [
      makeSession({ sessionId: 's1', errorCount: 5, toolCallCount: 8 }),
      makeSession({ sessionId: 's2', messageCount: 1 }),
    ];
    const insights = runInsights(sessions);
    const ids = insights.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
