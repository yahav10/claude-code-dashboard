import type { Insight } from '@csi/shared-types';
import type { RuleInput } from '../types';

export function modelMismatchRule({ session }: RuleInput): Insight | null {
  const usesOpus = session.modelsUsed.some((m) => m.includes('opus'));
  if (!usesOpus) return null;
  // Simple task heuristic: few messages, low output, few tool calls
  if (session.messageCount > 10 || session.totalOutputTokens > 5000 || session.toolCallCount > 5) {
    return null;
  }
  return {
    id: `model-mismatch-${session.sessionId}`,
    rule: 'model-mismatch',
    severity: 'info',
    category: 'cost',
    sessionId: session.sessionId,
    title: 'Opus used for a simple task',
    description: `This session used Opus but only had ${session.messageCount} messages and ${session.toolCallCount} tool calls.`,
    recommendation: 'Consider using Sonnet or Haiku for simpler tasks to reduce costs.',
    data: { modelsUsed: session.modelsUsed, messageCount: session.messageCount },
  };
}
