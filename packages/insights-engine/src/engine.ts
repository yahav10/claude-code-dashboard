import type { Insight } from '@csi/shared-types';
import type { SessionSummary } from '@csi/session-parser';
import { ALL_RULES } from './rules';

const SEVERITY_ORDER: Record<string, number> = { critical: 0, warning: 1, info: 2 };

export function runInsights(allSessions: SessionSummary[]): Insight[] {
  const insights: Insight[] = [];

  for (const session of allSessions) {
    for (const rule of ALL_RULES) {
      const insight = rule({ session, allSessions });
      if (insight) {
        insights.push(insight);
      }
    }
  }

  insights.sort((a, b) => {
    return (SEVERITY_ORDER[a.severity] ?? 2) - (SEVERITY_ORDER[b.severity] ?? 2);
  });

  return insights;
}
