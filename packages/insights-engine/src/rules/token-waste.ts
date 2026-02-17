import type { Insight } from '@csi/shared-types';
import type { RuleInput } from '../types';

export function tokenWasteRule({ session }: RuleInput): Insight | null {
  if (session.messageCount < 2) return null;
  const costPerMessage = session.totalCostUsd / session.messageCount;
  if (costPerMessage < 0.50) return null;
  return {
    id: `token-waste-${session.sessionId}`,
    rule: 'token-waste',
    severity: 'warning',
    category: 'cost',
    sessionId: session.sessionId,
    title: 'High cost per message',
    description: `Average cost of $${costPerMessage.toFixed(2)} per message suggests token waste.`,
    recommendation: 'Consider breaking complex tasks into smaller, more focused sessions.',
    data: { costPerMessage, totalCost: session.totalCostUsd, messageCount: session.messageCount },
  };
}
