import type { Insight } from '@csi/shared-types';
import type { RuleInput } from '../types';

export function costSpikeRule({ session, allSessions }: RuleInput): Insight | null {
  if (allSessions.length < 3) return null;
  const avgCost = allSessions.reduce((sum, s) => sum + s.totalCostUsd, 0) / allSessions.length;
  if (avgCost === 0) return null;
  const ratio = session.totalCostUsd / avgCost;
  if (ratio < 3) return null;
  return {
    id: `cost-spike-${session.sessionId}`,
    rule: 'cost-spike',
    severity: 'warning',
    category: 'cost',
    sessionId: session.sessionId,
    title: 'Cost spike detected',
    description: `This session cost $${session.totalCostUsd.toFixed(2)}, which is ${ratio.toFixed(1)}x the average of $${avgCost.toFixed(2)}.`,
    recommendation: 'Review session for unnecessary long-running operations or model upgrades.',
    data: { sessionCost: session.totalCostUsd, avgCost, ratio },
  };
}
