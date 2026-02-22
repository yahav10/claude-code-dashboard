import { describe, it, expect } from 'vitest';
import { costSpikeRule } from '../rules/cost-spike';
import { toolLoopRule } from '../rules/tool-loop';
import { contextBloatRule } from '../rules/context-bloat';
import { errorCascadeRule } from '../rules/error-cascade';
import { idleSessionRule } from '../rules/idle-session';
import { modelMismatchRule } from '../rules/model-mismatch';
import { largeOutputRule } from '../rules/large-output';
import { abandonedSessionRule } from '../rules/abandoned-session';
import { cacheMissRateRule } from '../rules/cache-miss-rate';
import { tokenWasteRule } from '../rules/token-waste';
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

describe('costSpikeRule', () => {
  it('returns warning when session cost is 3x average', () => {
    const expensive = makeSession({ sessionId: 'expensive', totalCostUsd: 1.50 });
    const normal1 = makeSession({ sessionId: 'n1', totalCostUsd: 0.10 });
    const normal2 = makeSession({ sessionId: 'n2', totalCostUsd: 0.10 });
    const normal3 = makeSession({ sessionId: 'n3', totalCostUsd: 0.10 });
    const allSessions = [expensive, normal1, normal2, normal3];
    const result = costSpikeRule({ session: expensive, allSessions });
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('warning');
  });

  it('returns null for average-cost sessions', () => {
    const normal = makeSession({ totalCostUsd: 0.10 });
    const allSessions = [normal, makeSession({ sessionId: 'n2', totalCostUsd: 0.10 })];
    const result = costSpikeRule({ session: normal, allSessions });
    expect(result).toBeNull();
  });
});

describe('toolLoopRule', () => {
  it('returns warning for 5+ consecutive same-tool calls', () => {
    const session = makeSession({ toolCallCount: 10, uniqueTools: ['Bash'] });
    const result = toolLoopRule({ session, allSessions: [session] });
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('warning');
  });

  it('returns null for diverse tool usage', () => {
    const session = makeSession({ toolCallCount: 5, uniqueTools: ['Read', 'Edit', 'Grep', 'Bash', 'Write'] });
    const result = toolLoopRule({ session, allSessions: [session] });
    expect(result).toBeNull();
  });
});

describe('contextBloatRule', () => {
  it('returns warning when cache creation dominates input', () => {
    const session = makeSession({ totalInputTokens: 10000, totalCacheReadTokens: 500 });
    const result = contextBloatRule({ session, allSessions: [session] });
    expect(result).not.toBeNull();
    expect(result!.category).toBe('context');
  });

  it('returns null when cache read ratio is healthy', () => {
    const session = makeSession({ totalInputTokens: 10000, totalCacheReadTokens: 9000 });
    const result = contextBloatRule({ session, allSessions: [session] });
    expect(result).toBeNull();
  });
});

describe('errorCascadeRule', () => {
  it('returns critical for high error count', () => {
    const session = makeSession({ errorCount: 5, toolCallCount: 8 });
    const result = errorCascadeRule({ session, allSessions: [session] });
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('critical');
  });

  it('returns null for low error count', () => {
    const session = makeSession({ errorCount: 1, toolCallCount: 20 });
    const result = errorCascadeRule({ session, allSessions: [session] });
    expect(result).toBeNull();
  });
});

describe('idleSessionRule', () => {
  it('returns info for long duration with few messages', () => {
    const session = makeSession({ durationMs: 60 * 60 * 1000, messageCount: 3 });
    const result = idleSessionRule({ session, allSessions: [session] });
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('info');
  });

  it('returns null for active sessions', () => {
    const session = makeSession({ durationMs: 10 * 60 * 1000, messageCount: 20 });
    const result = idleSessionRule({ session, allSessions: [session] });
    expect(result).toBeNull();
  });
});

describe('modelMismatchRule', () => {
  it('returns info when opus is used for simple tasks', () => {
    const session = makeSession({
      modelsUsed: ['claude-opus-4-6'],
      totalOutputTokens: 200,
      messageCount: 4,
      toolCallCount: 1,
    });
    const result = modelMismatchRule({ session, allSessions: [session] });
    expect(result).not.toBeNull();
  });

  it('returns null for complex opus sessions', () => {
    const session = makeSession({
      modelsUsed: ['claude-opus-4-6'],
      totalOutputTokens: 50000,
      messageCount: 40,
      toolCallCount: 20,
    });
    const result = modelMismatchRule({ session, allSessions: [session] });
    expect(result).toBeNull();
  });
});

describe('largeOutputRule', () => {
  it('returns warning for very high output tokens', () => {
    const session = makeSession({ totalOutputTokens: 100000 });
    const result = largeOutputRule({ session, allSessions: [session] });
    expect(result).not.toBeNull();
  });

  it('returns null for normal output', () => {
    const session = makeSession({ totalOutputTokens: 2000 });
    const result = largeOutputRule({ session, allSessions: [session] });
    expect(result).toBeNull();
  });
});

describe('abandonedSessionRule', () => {
  it('returns info for sessions with only 1-2 messages', () => {
    const session = makeSession({ messageCount: 1 });
    const result = abandonedSessionRule({ session, allSessions: [session] });
    expect(result).not.toBeNull();
    expect(result!.severity).toBe('info');
  });

  it('returns null for active sessions', () => {
    const session = makeSession({ messageCount: 10 });
    const result = abandonedSessionRule({ session, allSessions: [session] });
    expect(result).toBeNull();
  });
});

describe('cacheMissRateRule', () => {
  it('returns warning when cache hit rate is very low', () => {
    const session = makeSession({ totalInputTokens: 50000, totalCacheReadTokens: 0 });
    const result = cacheMissRateRule({ session, allSessions: [session] });
    expect(result).not.toBeNull();
  });

  it('returns null for good cache hit rate', () => {
    const session = makeSession({ totalInputTokens: 10000, totalCacheReadTokens: 8000 });
    const result = cacheMissRateRule({ session, allSessions: [session] });
    expect(result).toBeNull();
  });
});

describe('tokenWasteRule', () => {
  it('returns warning for high cost low message ratio', () => {
    const session = makeSession({ totalCostUsd: 2.0, messageCount: 2 });
    const result = tokenWasteRule({ session, allSessions: [session] });
    expect(result).not.toBeNull();
  });

  it('returns null for efficient sessions', () => {
    const session = makeSession({ totalCostUsd: 0.05, messageCount: 20 });
    const result = tokenWasteRule({ session, allSessions: [session] });
    expect(result).toBeNull();
  });
});
