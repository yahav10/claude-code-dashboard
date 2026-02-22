import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type {
  AgentSessionState,
  ServerSessionInit,
  ServerAssistantMessage,
  ServerAssistantPartial,
  ServerToolUse,
  ServerToolResult,
  ServerPermissionRequest,
  ServerSessionResult,
  ServerSessionError,
  ServerModelsList,
} from '@csi/shared-types';

// ─── Store Types ───────────────────────────────────────────────────

export interface AgentChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  contentBlocks?: Array<{ type: string; text: string }>;
  streamingText?: string;
  isStreaming?: boolean;
  timestamp: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  costUsd?: number;
  toolCalls: AgentToolCall[];
}

export interface AgentToolCall {
  toolUseId: string;
  toolName: string;
  input: unknown;
  output?: unknown;
  isError?: boolean;
  expanded: boolean;
  status: 'pending' | 'running' | 'complete' | 'error';
}

export interface AgentPermissionRequest {
  requestId: string;
  toolName: string;
  input: unknown;
  riskLevel: 'low' | 'medium' | 'high';
  timestamp: string;
}

// ─── Store ─────────────────────────────────────────────────────────

export const useAgentStore = defineStore('agent', () => {
  // Connection state
  const sessionState = ref<AgentSessionState>('disconnected');
  const sessionId = ref<string | null>(null);
  const currentModel = ref('');
  const currentPermissionMode = ref('default');
  const availableTools = ref<string[]>([]);
  const cwd = ref('');

  // Chat
  const messages = ref<AgentChatMessage[]>([]);
  const streamingMessageId = ref<string | null>(null);

  // Tool calls
  const activeToolCalls = ref<Map<string, AgentToolCall>>(new Map());

  // Permissions
  const pendingPermissions = ref<AgentPermissionRequest[]>([]);

  // Models
  const availableModels = ref<Array<{ value: string; displayName: string }>>([]);

  // Result
  const sessionResult = ref<{
    subtype: string;
    result?: string;
    totalCostUsd: number;
    durationMs: number;
    numTurns: number;
  } | null>(null);

  // Error
  const lastError = ref<string | null>(null);

  // ─── Computed ──────────────────────────────────────────────────

  const isConnected = computed(() => sessionState.value !== 'disconnected');
  const isExecuting = computed(() => sessionState.value === 'executing');
  const hasPendingApproval = computed(() => pendingPermissions.value.length > 0);

  const totalCost = computed(() =>
    messages.value.reduce((sum, m) => sum + (m.costUsd ?? 0), 0),
  );

  const totalTokens = computed(() =>
    messages.value.reduce((sum, m) => sum + (m.inputTokens ?? 0) + (m.outputTokens ?? 0), 0),
  );

  // ─── Handlers ──────────────────────────────────────────────────

  function handleInit(data: ServerSessionInit) {
    sessionId.value = data.sessionId;
    currentModel.value = data.model;
    currentPermissionMode.value = data.permissionMode;
    availableTools.value = data.tools;
    cwd.value = data.cwd;
    lastError.value = null;
    sessionResult.value = null;
  }

  function handleStateChange(state: AgentSessionState) {
    sessionState.value = state;
  }

  function handleAssistantMessage(data: ServerAssistantMessage) {
    // Check if we have a streaming message to finalize
    const streamingIdx = messages.value.findIndex((m) => m.id === streamingMessageId.value);
    if (streamingIdx >= 0) {
      const msg = messages.value[streamingIdx];
      msg.isStreaming = false;
      msg.contentBlocks = data.content;
      msg.content = data.content
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('\n');
      msg.model = data.model;
      msg.inputTokens = data.inputTokens;
      msg.outputTokens = data.outputTokens;
      msg.costUsd = data.costUsd;
      streamingMessageId.value = null;
      return;
    }

    // No streaming message — add as complete message
    messages.value.push({
      id: data.uuid,
      role: 'assistant',
      content: data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n'),
      contentBlocks: data.content,
      timestamp: new Date().toISOString(),
      model: data.model,
      inputTokens: data.inputTokens,
      outputTokens: data.outputTokens,
      costUsd: data.costUsd,
      toolCalls: [],
    });
  }

  function handleAssistantPartial(data: ServerAssistantPartial) {
    const eventType = data.event.type;

    if (eventType === 'message_start') {
      // Create a new streaming placeholder
      const id = data.uuid;
      messages.value.push({
        id,
        role: 'assistant',
        content: '',
        streamingText: '',
        isStreaming: true,
        timestamp: new Date().toISOString(),
        toolCalls: [],
      });
      streamingMessageId.value = id;
      return;
    }

    if (!streamingMessageId.value) return;
    const msg = messages.value.find((m) => m.id === streamingMessageId.value);
    if (!msg) return;

    if (eventType === 'content_block_delta') {
      const delta = data.event.delta;
      if (delta?.type === 'text_delta' && delta.text) {
        msg.streamingText = (msg.streamingText ?? '') + delta.text;
        msg.content = msg.streamingText;
      }
    } else if (eventType === 'message_stop') {
      // The full assistant:message will arrive shortly to finalize
    }
  }

  function handleToolUse(data: ServerToolUse) {
    const toolCall: AgentToolCall = {
      toolUseId: data.toolUseId,
      toolName: data.toolName,
      input: data.input,
      expanded: false,
      status: 'running',
    };

    activeToolCalls.value.set(data.toolUseId, toolCall);

    // Attach to the most recent assistant message
    const lastAssistant = [...messages.value].reverse().find((m) => m.role === 'assistant');
    if (lastAssistant) {
      lastAssistant.toolCalls.push(toolCall);
    }
  }

  function handleToolResult(data: ServerToolResult) {
    const toolCall = activeToolCalls.value.get(data.toolUseId);
    if (toolCall) {
      toolCall.output = data.output;
      toolCall.isError = data.isError;
      toolCall.status = data.isError ? 'error' : 'complete';
    }
  }

  function handlePermissionRequest(data: ServerPermissionRequest) {
    pendingPermissions.value.push({
      requestId: data.requestId,
      toolName: data.toolName,
      input: data.input,
      riskLevel: data.riskLevel,
      timestamp: new Date().toISOString(),
    });
  }

  function handleResult(data: ServerSessionResult) {
    sessionResult.value = {
      subtype: data.subtype,
      result: data.result,
      totalCostUsd: data.totalCostUsd,
      durationMs: data.durationMs,
      numTurns: data.numTurns,
    };
  }

  function handleError(data: ServerSessionError) {
    lastError.value = data.message;
  }

  function handleModels(data: ServerModelsList) {
    availableModels.value = data.models;
  }

  // ─── Actions ───────────────────────────────────────────────────

  function addUserMessage(text: string) {
    messages.value.push({
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
      toolCalls: [],
    });
  }

  function resolvePermission(requestId: string) {
    pendingPermissions.value = pendingPermissions.value.filter(
      (p) => p.requestId !== requestId,
    );
  }

  function reset() {
    sessionState.value = 'disconnected';
    sessionId.value = null;
    messages.value = [];
    streamingMessageId.value = null;
    activeToolCalls.value.clear();
    pendingPermissions.value = [];
    sessionResult.value = null;
    lastError.value = null;
    currentModel.value = '';
    currentPermissionMode.value = 'default';
  }

  return {
    // State
    sessionState, sessionId, currentModel, currentPermissionMode,
    availableTools, cwd, messages, streamingMessageId,
    activeToolCalls, pendingPermissions, availableModels,
    sessionResult, lastError,
    // Computed
    isConnected, isExecuting, hasPendingApproval, totalCost, totalTokens,
    // Handlers
    handleInit, handleStateChange, handleAssistantMessage,
    handleAssistantPartial, handleToolUse, handleToolResult,
    handlePermissionRequest, handleResult, handleError, handleModels,
    // Actions
    addUserMessage, resolvePermission, reset,
  };
});
