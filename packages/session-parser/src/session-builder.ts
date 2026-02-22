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
  totalCacheCreationTokens: number;
  cacheHitRate: number;
  totalCostUsd: number;
  toolCallCount: number;
  errorCount: number;
  modelsUsed: string[];
  uniqueTools: string[];
  // New metadata fields
  cliVersion: string | null;
  permissionMode: string | null;
  slug: string | null;
  compactionCount: number;
  filesModifiedCount: number;
  skillsUsed: string[];
  thinkingBlockCount: number;
  imageCount: number;
}

export function buildSessionSummary(
  sessionId: string,
  records: SessionRecord[],
): SessionSummary {
  const empty: SessionSummary = {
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
    totalCacheCreationTokens: 0,
    cacheHitRate: 0,
    totalCostUsd: 0,
    toolCallCount: 0,
    errorCount: 0,
    modelsUsed: [],
    uniqueTools: [],
    cliVersion: null,
    permissionMode: null,
    slug: null,
    compactionCount: 0,
    filesModifiedCount: 0,
    skillsUsed: [],
    thinkingBlockCount: 0,
    imageCount: 0,
  };

  if (records.length === 0) return empty;

  let firstPrompt: string | null = null;
  let projectPath: string | null = null;
  let gitBranch: string | null = null;
  let cliVersion: string | null = null;
  let permissionMode: string | null = null;
  let slug: string | null = null;
  const timestamps: number[] = [];
  const models = new Set<string>();
  const tools = new Set<string>();
  const skills = new Set<string>();
  const modifiedFiles = new Set<string>();
  let toolCallCount = 0;
  let errorCount = 0;
  let messageCount = 0;
  let compactionCount = 0;
  let thinkingBlockCount = 0;
  let imageCount = 0;

  const costMessages: Array<{ model: string; usage: TokenUsage }> = [];

  for (const record of records) {
    if ('timestamp' in record && record.timestamp) {
      const ts = new Date(record.timestamp).getTime();
      if (!isNaN(ts)) timestamps.push(ts);
    }

    switch (record.type) {
      case 'user': {
        messageCount++;
        const content = record.message.content;
        if (!firstPrompt) {
          if (typeof content === 'string') {
            firstPrompt = content;
          } else if (Array.isArray(content) && content.length > 0) {
            const firstText = content.find((b: Record<string, unknown>) => b.type === 'text') as { text?: string } | undefined;
            if (firstText?.text) firstPrompt = firstText.text;
          }
        }
        // Count image blocks in user messages
        if (Array.isArray(content)) {
          for (const block of content) {
            if ((block as Record<string, unknown>).type === 'image') imageCount++;
          }
        }
        if (!projectPath && record.cwd) projectPath = record.cwd;
        if (!gitBranch && record.gitBranch) gitBranch = record.gitBranch;
        if (!cliVersion && record.version) cliVersion = record.version;
        if (!permissionMode && record.permissionMode) permissionMode = record.permissionMode;
        if (!slug && record.slug) slug = record.slug;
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
        const assistantContent = record.message.content;
        if (Array.isArray(assistantContent)) {
          for (const block of assistantContent) {
            if (block.type === 'tool_use') {
              toolCallCount++;
              tools.add(block.name);
              // Track skills
              if (block.name === 'Skill') {
                const inp = block.input as Record<string, unknown> | undefined;
                if (inp && typeof inp.skill === 'string') {
                  const parts = inp.skill.split(':');
                  skills.add(parts[parts.length - 1]);
                }
              }
            } else if (block.type === 'thinking') {
              thinkingBlockCount++;
            }
          }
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
      case 'system': {
        if (record.subtype === 'compact_boundary') compactionCount++;
        break;
      }
      case 'file-history-snapshot': {
        const backups = record.snapshot?.trackedFileBackups;
        if (backups && typeof backups === 'object') {
          for (const filePath of Object.keys(backups)) {
            modifiedFiles.add(filePath);
          }
        }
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
  let totalCacheCreationTokens = 0;
  for (const msg of costMessages) {
    totalInputTokens += msg.usage.input_tokens;
    totalOutputTokens += msg.usage.output_tokens;
    totalCacheReadTokens += msg.usage.cache_read_input_tokens;
    totalCacheCreationTokens += msg.usage.cache_creation_input_tokens;
  }

  const totalReadable = totalCacheReadTokens + totalInputTokens;
  const cacheHitRate = totalReadable > 0 ? totalCacheReadTokens / totalReadable : 0;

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
    totalCacheCreationTokens,
    cacheHitRate,
    totalCostUsd: sessionCost.totalCost,
    toolCallCount,
    errorCount,
    modelsUsed: Array.from(models),
    uniqueTools: Array.from(tools),
    cliVersion,
    permissionMode,
    slug,
    compactionCount,
    filesModifiedCount: modifiedFiles.size,
    skillsUsed: Array.from(skills),
    thinkingBlockCount,
    imageCount,
  };
}
