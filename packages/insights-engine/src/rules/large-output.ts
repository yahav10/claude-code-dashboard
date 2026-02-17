import type { Insight } from '@csi/shared-types';
import type { RuleInput } from '../types';

const LARGE_OUTPUT_THRESHOLD = 50000;

export function largeOutputRule({ session }: RuleInput): Insight | null {
  if (session.totalOutputTokens < LARGE_OUTPUT_THRESHOLD) return null;
  return {
    id: `large-output-${session.sessionId}`,
    rule: 'large-output',
    severity: 'warning',
    category: 'cost',
    sessionId: session.sessionId,
    title: 'Very large output token count',
    description: `Session generated ${session.totalOutputTokens.toLocaleString()} output tokens. Output tokens are the most expensive.`,
    recommendation: 'Review if the agent was generating unnecessary verbose output.',
    data: { totalOutputTokens: session.totalOutputTokens },
  };
}
