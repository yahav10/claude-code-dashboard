import type { Insight } from '@csi/shared-types';
import type { RuleInput } from '../types';

export function errorCascadeRule({ session }: RuleInput): Insight | null {
  if (session.errorCount < 3) return null;
  const errorRate = session.errorCount / Math.max(session.toolCallCount, 1);
  if (errorRate < 0.3) return null;
  return {
    id: `error-cascade-${session.sessionId}`,
    rule: 'error-cascade',
    severity: 'critical',
    category: 'performance',
    sessionId: session.sessionId,
    title: 'Error cascade detected',
    description: `${session.errorCount} tool errors out of ${session.toolCallCount} calls (${(errorRate * 100).toFixed(0)}% error rate).`,
    recommendation: 'Review the session for recurring failures that may need manual intervention.',
    data: { errorCount: session.errorCount, toolCallCount: session.toolCallCount, errorRate },
  };
}
