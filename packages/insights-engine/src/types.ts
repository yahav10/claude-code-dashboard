import type { Insight } from '@csi/shared-types';
import type { SessionSummary } from '@csi/session-parser';

export interface RuleInput {
  session: SessionSummary;
  allSessions: SessionSummary[];
}

export type Rule = (input: RuleInput) => Insight | null;
