import type { Insight } from '@csi/shared-types';
import type { RuleInput } from '../types';

const ONE_HOUR_MS = 60 * 60 * 1000;

export function idleSessionRule({ session }: RuleInput): Insight | null {
  if (session.durationMs < ONE_HOUR_MS) return null;
  const messagesPerHour = session.messageCount / (session.durationMs / ONE_HOUR_MS);
  if (messagesPerHour >= 5) return null;
  return {
    id: `idle-session-${session.sessionId}`,
    rule: 'idle-session',
    severity: 'info',
    category: 'efficiency',
    sessionId: session.sessionId,
    title: 'Session appears mostly idle',
    description: `Session lasted ${(session.durationMs / ONE_HOUR_MS).toFixed(1)} hours but only had ${session.messageCount} messages (${messagesPerHour.toFixed(1)}/hr).`,
    recommendation: 'Consider ending idle sessions to keep analytics accurate.',
    data: { durationMs: session.durationMs, messageCount: session.messageCount, messagesPerHour },
  };
}
