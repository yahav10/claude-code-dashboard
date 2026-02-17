import type { Insight } from '@csi/shared-types';
import type { RuleInput } from '../types';

export function toolLoopRule({ session }: RuleInput): Insight | null {
  if (session.toolCallCount < 5) return null;
  if (session.uniqueTools.length > 1) return null;
  // Only 1 unique tool used 5+ times suggests a loop
  return {
    id: `tool-loop-${session.sessionId}`,
    rule: 'tool-loop',
    severity: 'warning',
    category: 'efficiency',
    sessionId: session.sessionId,
    title: 'Possible tool loop detected',
    description: `Session used only "${session.uniqueTools[0]}" ${session.toolCallCount} times, suggesting a repetitive loop.`,
    recommendation: 'Check if the agent was stuck retrying the same operation.',
    data: { toolName: session.uniqueTools[0], count: session.toolCallCount },
  };
}
