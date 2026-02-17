import type { Insight } from '@csi/shared-types';
import type { RuleInput } from '../types';

export function contextBloatRule({ session }: RuleInput): Insight | null {
  if (session.totalInputTokens < 1000) return null;
  const cacheHitRate = session.totalCacheReadTokens / session.totalInputTokens;
  if (cacheHitRate >= 0.2) return null;
  return {
    id: `context-bloat-${session.sessionId}`,
    rule: 'context-bloat',
    severity: 'warning',
    category: 'context',
    sessionId: session.sessionId,
    title: 'Low cache hit rate — context may be bloated',
    description: `Only ${(cacheHitRate * 100).toFixed(1)}% of input tokens came from cache. This means most context is being re-sent each turn.`,
    recommendation: 'Consider shorter prompts or breaking the conversation into smaller sessions.',
    data: { cacheHitRate, totalInputTokens: session.totalInputTokens },
  };
}
