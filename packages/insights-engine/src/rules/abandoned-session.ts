import type { Insight } from '@csi/shared-types';
import type { RuleInput } from '../types';

export function abandonedSessionRule({ session }: RuleInput): Insight | null {
  if (session.messageCount > 2) return null;
  return {
    id: `abandoned-session-${session.sessionId}`,
    rule: 'abandoned-session',
    severity: 'info',
    category: 'efficiency',
    sessionId: session.sessionId,
    title: 'Abandoned session',
    description: `This session only had ${session.messageCount} message(s) and appears to have been abandoned.`,
    recommendation: 'This is normal for exploratory prompts, but may indicate unclear task framing.',
    data: { messageCount: session.messageCount },
  };
}
