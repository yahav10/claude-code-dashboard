// ─── Agent Session State ───────────────────────────────────────────

export type AgentSessionState =
  | 'idle'
  | 'executing'
  | 'waiting_for_input'
  | 'waiting_for_approval'
  | 'error'
  | 'disconnected'
  | 'completed';

export type RiskLevel = 'low' | 'medium' | 'high';

// ─── Client → Server Messages ──────────────────────────────────────

export interface ClientSessionStart {
  type: 'session:start';
  projectPath: string;
  model?: string;
  permissionMode: 'default' | 'acceptEdits' | 'plan';
  prompt: string;
}

export interface ClientSessionResume {
  type: 'session:resume';
  sessionId: string;
  prompt?: string;
}

export interface ClientUserMessage {
  type: 'user:message';
  text: string;
}

export interface ClientPermissionRespond {
  type: 'permission:respond';
  requestId: string;
  decision: 'allow' | 'deny';
  message?: string;
}

export interface ClientInterrupt {
  type: 'session:interrupt';
}

export interface ClientSetPermissionMode {
  type: 'session:setPermissionMode';
  mode: 'default' | 'acceptEdits' | 'plan';
}

export interface ClientSetModel {
  type: 'session:setModel';
  model: string;
}

export interface ClientPing {
  type: 'ping';
}

export type ClientMessage =
  | ClientSessionStart
  | ClientSessionResume
  | ClientUserMessage
  | ClientPermissionRespond
  | ClientInterrupt
  | ClientSetPermissionMode
  | ClientSetModel
  | ClientPing;

// ─── Server → Client Messages ──────────────────────────────────────

export interface ServerSessionInit {
  type: 'session:init';
  sessionId: string;
  model: string;
  permissionMode: string;
  tools: string[];
  cwd: string;
}

export interface ServerStateChange {
  type: 'session:state';
  state: AgentSessionState;
}

export interface ServerAssistantMessage {
  type: 'assistant:message';
  uuid: string;
  content: Array<{ type: string; text: string }>;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  costUsd?: number;
}

export interface ServerAssistantPartial {
  type: 'assistant:partial';
  uuid: string;
  event: {
    type: string;
    index?: number;
    content_block?: { type: string; text?: string };
    delta?: { type: string; text?: string };
  };
}

export interface ServerToolUse {
  type: 'tool:use';
  toolUseId: string;
  toolName: string;
  input: unknown;
  uuid: string;
}

export interface ServerToolResult {
  type: 'tool:result';
  toolUseId: string;
  toolName: string;
  output: unknown;
  isError: boolean;
}

export interface ServerPermissionRequest {
  type: 'permission:request';
  requestId: string;
  toolName: string;
  input: unknown;
  riskLevel: RiskLevel;
}

export interface ServerSessionResult {
  type: 'session:result';
  subtype: string;
  result?: string;
  totalCostUsd: number;
  durationMs: number;
  numTurns: number;
}

export interface ServerSessionError {
  type: 'session:error';
  message: string;
  recoverable: boolean;
}

export interface ServerModelsList {
  type: 'models:list';
  models: Array<{ value: string; displayName: string }>;
}

export interface ServerPong {
  type: 'pong';
}

export type ServerMessage =
  | ServerSessionInit
  | ServerStateChange
  | ServerAssistantMessage
  | ServerAssistantPartial
  | ServerToolUse
  | ServerToolResult
  | ServerPermissionRequest
  | ServerSessionResult
  | ServerSessionError
  | ServerModelsList
  | ServerPong;
