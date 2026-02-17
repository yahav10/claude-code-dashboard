import { z } from 'zod';

export const SessionListItemSchema = z.object({
  id: z.string(),
  projectPath: z.string(),
  gitBranch: z.string().nullable(),
  firstPrompt: z.string().nullable(),
  messageCount: z.number(),
  createdAt: z.string(),
  modifiedAt: z.string(),
  durationMs: z.number(),
  totalInputTokens: z.number(),
  totalOutputTokens: z.number(),
  totalCacheReadTokens: z.number(),
  totalCostUsd: z.number(),
  toolCallCount: z.number(),
  errorCount: z.number(),
  modelsUsed: z.array(z.string()),
  uniqueTools: z.array(z.string()),
});
export type SessionListItem = z.infer<typeof SessionListItemSchema>;

export const OverviewStatsSchema = z.object({
  totalSessions: z.number(),
  totalCostUsd: z.number(),
  totalInputTokens: z.number(),
  totalOutputTokens: z.number(),
  avgCostPerSession: z.number(),
  activeSessions: z.number(),
  dailyActivity: z.array(z.object({
    date: z.string(),
    sessionCount: z.number(),
    messageCount: z.number(),
    costUsd: z.number(),
    tokenCount: z.number(),
  })),
  modelDistribution: z.array(z.object({
    model: z.string(),
    tokenCount: z.number(),
    costUsd: z.number(),
    percentage: z.number(),
  })),
  hourlyHeatmap: z.array(z.object({
    dayOfWeek: z.number(),
    hour: z.number(),
    count: z.number(),
  })),
});
export type OverviewStats = z.infer<typeof OverviewStatsSchema>;

export const TimelineEventSchema = z.object({
  id: z.string(),
  lane: z.string(),
  type: z.string(),
  startTime: z.string(),
  endTime: z.string().nullable(),
  durationMs: z.number(),
  label: z.string(),
  model: z.string().nullable(),
  tokens: z.number().nullable(),
  isError: z.boolean(),
  parentId: z.string().nullable(),
  toolName: z.string().nullable(),
});
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;

export const InsightSchema = z.object({
  id: z.string(),
  rule: z.string(),
  severity: z.enum(['info', 'warning', 'critical']),
  category: z.enum(['cost', 'performance', 'efficiency', 'context']),
  sessionId: z.string().nullable(),
  title: z.string(),
  description: z.string(),
  recommendation: z.string(),
  data: z.record(z.unknown()),
});
export type Insight = z.infer<typeof InsightSchema>;

export const CostBreakdownSchema = z.object({
  totalCostUsd: z.number(),
  byModel: z.array(z.object({
    model: z.string(),
    inputCost: z.number(),
    outputCost: z.number(),
    cacheReadCost: z.number(),
    cacheWriteCost: z.number(),
    totalCost: z.number(),
  })),
  byDay: z.array(z.object({
    date: z.string(),
    costUsd: z.number(),
  })),
  forecast30d: z.number().nullable(),
});
export type CostBreakdown = z.infer<typeof CostBreakdownSchema>;

export const ToolStatsSchema = z.object({
  tools: z.array(z.object({
    name: z.string(),
    invocationCount: z.number(),
    errorCount: z.number(),
    errorRate: z.number(),
    avgTokens: z.number(),
  })),
});
export type ToolStats = z.infer<typeof ToolStatsSchema>;

export const LiveSessionSchema = z.object({
  sessionId: z.string(),
  projectPath: z.string(),
  gitBranch: z.string().nullable(),
  state: z.enum(['active', 'idle', 'ended']),
  startedAt: z.string(),
  durationMs: z.number(),
  messageCount: z.number(),
  tokenCount: z.number(),
  costUsd: z.number(),
  currentTool: z.string().nullable(),
  currentModel: z.string().nullable(),
  subagents: z.array(z.object({
    agentId: z.string(),
    type: z.string().nullable(),
    state: z.enum(['active', 'idle', 'ended']),
    messageCount: z.number(),
    tokenCount: z.number(),
  })),
  todos: z.array(z.object({
    content: z.string(),
    status: z.string(),
    activeForm: z.string(),
  })),
});
export type LiveSession = z.infer<typeof LiveSessionSchema>;

export const SSEEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('session:active'), data: LiveSessionSchema }),
  z.object({ type: z.literal('session:idle'), data: z.object({ sessionId: z.string() }) }),
  z.object({ type: z.literal('session:ended'), data: z.object({ sessionId: z.string() }) }),
  z.object({ type: z.literal('message:new'), data: z.object({ sessionId: z.string(), record: z.unknown() }) }),
  z.object({ type: z.literal('todos:updated'), data: z.object({ sessionId: z.string(), todos: z.array(z.unknown()) }) }),
  z.object({ type: z.literal('stats:tick'), data: z.object({ tokens: z.number(), cost: z.number(), messageCount: z.number() }) }),
]);
export type SSEEvent = z.infer<typeof SSEEventSchema>;
