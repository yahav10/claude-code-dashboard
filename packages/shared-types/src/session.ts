import { z } from 'zod';

export const TokenUsageSchema = z.object({
  input_tokens: z.number().default(0),
  output_tokens: z.number().default(0),
  cache_read_input_tokens: z.number().default(0),
  cache_creation_input_tokens: z.number().default(0),
  cache_creation: z.object({
    ephemeral_5m_input_tokens: z.number().default(0),
    ephemeral_1h_input_tokens: z.number().default(0),
  }).optional(),
  service_tier: z.string().optional(),
});
export type TokenUsage = z.infer<typeof TokenUsageSchema>;

export const ContentBlockSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({ type: z.literal('tool_use'), id: z.string(), name: z.string(), input: z.unknown() }),
  z.object({ type: z.literal('tool_result'), tool_use_id: z.string(), content: z.unknown() }),
  z.object({ type: z.literal('thinking'), thinking: z.string(), signature: z.string().optional() }),
]);

// User message content is permissive — real JSONL includes image, tool_result, and other block types
export const UserMessageSchema = z.object({
  type: z.literal('user'),
  uuid: z.string(),
  parentUuid: z.string().nullable(),
  sessionId: z.string(),
  timestamp: z.string(),
  version: z.string().optional(),
  cwd: z.string().optional(),
  gitBranch: z.string().optional(),
  isSidechain: z.boolean().optional(),
  permissionMode: z.string().optional(),
  slug: z.string().optional(),
  message: z.object({
    role: z.literal('user'),
    content: z.array(z.record(z.unknown())).or(z.string()),
  }),
});
export type UserMessage = z.infer<typeof UserMessageSchema>;

export const AssistantMessageSchema = z.object({
  type: z.literal('assistant'),
  uuid: z.string(),
  parentUuid: z.string().nullable(),
  sessionId: z.string(),
  timestamp: z.string(),
  requestId: z.string().optional(),
  message: z.object({
    model: z.string().optional(),
    id: z.string().optional(),
    role: z.literal('assistant'),
    content: z.array(ContentBlockSchema).or(z.string()),
    usage: TokenUsageSchema.optional(),
    stop_reason: z.string().nullable().optional(),
  }),
});
export type AssistantMessage = z.infer<typeof AssistantMessageSchema>;

export const ToolUseSchema = z.object({
  type: z.literal('tool_use'),
  uuid: z.string(),
  parentUuid: z.string().nullable(),
  timestamp: z.string(),
  toolName: z.string(),
  toolInput: z.unknown(),
});
export type ToolUseRecord = z.infer<typeof ToolUseSchema>;

export const ToolResultSchema = z.object({
  type: z.literal('tool_result'),
  uuid: z.string(),
  parentUuid: z.string().nullable(),
  timestamp: z.string(),
  toolName: z.string(),
  result: z.unknown(),
  isError: z.boolean().default(false),
});
export type ToolResultRecord = z.infer<typeof ToolResultSchema>;

export const QueueOperationSchema = z.object({
  type: z.literal('queue-operation'),
  operation: z.string(),
  timestamp: z.string(),
  sessionId: z.string(),
});

export const SystemRecordSchema = z.object({
  type: z.literal('system'),
  subtype: z.string().optional(),
  timestamp: z.string().optional(),
  sessionId: z.string().optional(),
  compactMetadata: z.object({
    trigger: z.string().optional(),
    preTokens: z.number().optional(),
  }).optional(),
});
export type SystemRecord = z.infer<typeof SystemRecordSchema>;

export const FileHistorySnapshotSchema = z.object({
  type: z.literal('file-history-snapshot'),
  timestamp: z.string().optional(),
  sessionId: z.string().optional(),
  isSnapshotUpdate: z.boolean().optional(),
  snapshot: z.object({
    trackedFileBackups: z.record(z.unknown()).optional(),
  }).optional(),
});
export type FileHistorySnapshot = z.infer<typeof FileHistorySnapshotSchema>;

export const ProgressRecordSchema = z.object({
  type: z.literal('progress'),
  timestamp: z.string().optional(),
  toolUseID: z.string().optional(),
  parentToolUseID: z.string().optional(),
  data: z.unknown().optional(),
});
export type ProgressRecord = z.infer<typeof ProgressRecordSchema>;

export const SessionIndexEntrySchema = z.object({
  sessionId: z.string(),
  fullPath: z.string(),
  fileMtime: z.number(),
  firstPrompt: z.string().optional(),
  messageCount: z.number().optional(),
  created: z.string().optional(),
  modified: z.string().optional(),
  gitBranch: z.string().optional(),
  projectPath: z.string().optional(),
  isSidechain: z.boolean().optional(),
});
export type SessionIndexEntry = z.infer<typeof SessionIndexEntrySchema>;

export const SessionIndexSchema = z.object({
  version: z.number(),
  entries: z.array(SessionIndexEntrySchema),
  originalPath: z.string().optional(),
});
export type SessionIndex = z.infer<typeof SessionIndexSchema>;

export const SessionRecordSchema = z.discriminatedUnion('type', [
  UserMessageSchema,
  AssistantMessageSchema,
  ToolUseSchema,
  ToolResultSchema,
  QueueOperationSchema,
  SystemRecordSchema,
  FileHistorySnapshotSchema,
  ProgressRecordSchema,
]);
export type SessionRecord = z.infer<typeof SessionRecordSchema>;
