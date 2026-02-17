import type { Insight } from '@csi/shared-types';
import type { RuleInput } from '../types';

export function cacheMissRateRule({ session }: RuleInput): Insight | null {
  if (session.totalInputTokens < 10000) return null;
  const cacheHitRate = session.totalCacheReadTokens / session.totalInputTokens;
  if (cacheHitRate >= 0.1) return null;
  return {
    id: `cache-miss-rate-${session.sessionId}`,
    rule: 'cache-miss-rate',
    severity: 'warning',
    category: 'cost',
    sessionId: session.sessionId,
    title: 'Very low prompt cache hit rate',
    description: `Only ${(cacheHitRate * 100).toFixed(1)}% cache hit rate with ${session.totalInputTokens.toLocaleString()} input tokens.`,
    recommendation: 'Low cache hit rates increase costs. Check if conversation structure is causing frequent cache misses.',
    data: { cacheHitRate, totalInputTokens: session.totalInputTokens },
  };
}
