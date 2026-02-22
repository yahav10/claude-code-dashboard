export const MESSAGE_TYPES = [
  'user', 'assistant', 'tool_use', 'tool_result',
  'queue-operation', 'file-history-snapshot', 'system', 'progress',
] as const;
export type MessageType = (typeof MESSAGE_TYPES)[number];

export const TOOL_NAMES = [
  'Bash', 'Read', 'Write', 'Edit', 'Grep', 'Glob',
  'Task', 'WebSearch', 'WebFetch', 'TodoWrite',
  'AskUserQuestion', 'Skill', 'NotebookEdit',
  'EnterPlanMode', 'ExitPlanMode',
] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

export const INSIGHT_SEVERITIES = ['info', 'warning', 'critical'] as const;
export type InsightSeverity = (typeof INSIGHT_SEVERITIES)[number];

export const INSIGHT_CATEGORIES = ['cost', 'performance', 'efficiency', 'context'] as const;
export type InsightCategory = (typeof INSIGHT_CATEGORIES)[number];

export const SESSION_STATES = ['active', 'idle', 'ended'] as const;
export type SessionState = (typeof SESSION_STATES)[number];
