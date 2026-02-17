import type { SessionRecord, TokenUsage } from '@csi/shared-types';
import { calculateMessageCost, calculateSessionCost } from '@csi/cost-engine';

export interface SessionSummary {
  sessionId: string;
  projectPath: string | null;
  gitBranch: string | null;
  firstPrompt: string | null;
  messageCount: number;
  createdAt: string | null;
  modifiedAt: string | null;
  durationMs: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCacheReadTokens: number;
  totalCostUsd: number;
  toolCallCount: number;
  errorCount: number;
  modelsUsed: string[];
  uniqueTools: string[];
}

export function buildSessionSummary(
  sessionId: string,
  records: SessionRecord[],
): SessionSummary {
  if (records.length === 0) {
    return {
      sessionId,
      projectPath: null,
      gitBranch: null,
      firstPrompt: null,
      messageCount: 0,
      createdAt: null,
      modifiedAt: null,
      durationMs: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalCacheReadTokens: 0,
      totalCostUsd: 0,
      toolCallCount: 0,
      errorCount: 0,
      modelsUsed: [],
      uniqueTools: [],
    };
  }

  let firstPrompt: string | null = null;
  let projectPath: string | null = null;
  let gitBranch: string | null = null;
  const timestamps: number[] = [];
  const models = new Set<string>();
  const tools = new Set<string>();
  let toolCallCount = 0;
  let errorCount = 0;
  let messageCount = 0;

  const costMessages: Array<{ model: string; usage: TokenUsage }> = [];

  for (const record of records) {
    if ('timestamp' in record && record.timestamp) {
      const ts = new Date(record.timestamp).getTime();
      if (!isNaN(ts)) timestamps.push(ts);
    }

    switch (record.type) {
      case 'user': {
        messageCount++;
        if (!firstPrompt) {
          const content = record.message.content;
          if (typeof content === 'string') {
            firstPrompt = content;
          } else if (Array.isArray(content) && content.length > 0) {
            firstPrompt = content[0].text;
          }
        }
        if (!projectPath && record.cwd) {
          projectPath = record.cwd;
        }
        if (!gitBranch && record.gitBranch) {
          gitBranch = record.gitBranch;
        }
        break;
      }
      case 'assistant': {
        messageCount++;
        const model = record.message.model;
        if (model) models.add(model);
        const usage = record.message.usage;
        if (usage && model) {
          costMessages.push({ model, usage });
        }
        break;
      }
      case 'tool_use': {
        toolCallCount++;
        if (record.toolName) tools.add(record.toolName);
        break;
      }
      case 'tool_result': {
        if (record.isError) errorCount++;
        if (record.toolName) tools.add(record.toolName);
        break;
      }
    }
  }

  timestamps.sort((a, b) => a - b);
  const createdAt = timestamps.length > 0 ? new Date(timestamps[0]).toISOString() : null;
  const modifiedAt = timestamps.length > 0 ? new Date(timestamps[timestamps.length - 1]).toISOString() : null;
  const durationMs = timestamps.length >= 2 ? timestamps[timestamps.length - 1] - timestamps[0] : 0;

  const sessionCost = calculateSessionCost(costMessages);

  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalCacheReadTokens = 0;
  for (const msg of costMessages) {
    totalInputTokens += msg.usage.input_tokens;
    totalOutputTokens += msg.usage.output_tokens;
    totalCacheReadTokens += msg.usage.cache_read_input_tokens;
  }

  return {
    sessionId,
    projectPath,
    gitBranch,
    firstPrompt,
    messageCount,
    createdAt,
    modifiedAt,
    durationMs,
    totalInputTokens,
    totalOutputTokens,
    totalCacheReadTokens,
    totalCostUsd: sessionCost.totalCost,
    toolCallCount,
    errorCount,
    modelsUsed: Array.from(models),
    uniqueTools: Array.from(tools),
  };
}
