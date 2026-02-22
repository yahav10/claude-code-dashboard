import { ref, onUnmounted } from 'vue';
import { useAgentStore } from '../stores/agent';
import type { ClientMessage, ServerMessage } from '@csi/shared-types';

export type WsConnectionState = 'connecting' | 'connected' | 'disconnected';

export function useAgentSocket() {
  const connectionState = ref<WsConnectionState>('disconnected');
  const store = useAgentStore();

  let ws: WebSocket | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  function getWsUrl(): string {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${location.host}/api/agent/ws`;
  }

  function connect() {
    if (ws) return;
    connectionState.value = 'connecting';
    ws = new WebSocket(getWsUrl());

    ws.onopen = () => {
      connectionState.value = 'connected';
      heartbeatTimer = setInterval(() => {
        if (ws?.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 30_000);
    };

    ws.onmessage = (event) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      dispatch(msg);
    };

    ws.onclose = () => {
      cleanup();
      connectionState.value = 'disconnected';
      store.handleStateChange('disconnected');
    };

    ws.onerror = () => {
      cleanup();
      connectionState.value = 'disconnected';
    };
  }

  function dispatch(msg: ServerMessage) {
    switch (msg.type) {
      case 'session:init': store.handleInit(msg); break;
      case 'session:state': store.handleStateChange(msg.state); break;
      case 'assistant:message': store.handleAssistantMessage(msg); break;
      case 'assistant:partial': store.handleAssistantPartial(msg); break;
      case 'tool:use': store.handleToolUse(msg); break;
      case 'tool:result': store.handleToolResult(msg); break;
      case 'permission:request': store.handlePermissionRequest(msg); break;
      case 'session:result': store.handleResult(msg); break;
      case 'session:error': store.handleError(msg); break;
      case 'models:list': store.handleModels(msg); break;
      case 'pong': break; // ignore heartbeat response
    }
  }

  function send(msg: ClientMessage) {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  // ─── Convenience methods ─────────────────────────────────────

  function startSession(config: {
    projectPath: string;
    model?: string;
    permissionMode: 'default' | 'acceptEdits' | 'plan';
    prompt: string;
  }) {
    send({ type: 'session:start', ...config });
  }

  function resumeSession(sessionId: string, prompt?: string) {
    send({ type: 'session:resume', sessionId, prompt });
  }

  function sendMessage(text: string) {
    store.addUserMessage(text);
    send({ type: 'user:message', text });
  }

  function approvePermission(requestId: string) {
    store.resolvePermission(requestId);
    send({ type: 'permission:respond', requestId, decision: 'allow' });
  }

  function denyPermission(requestId: string, message?: string) {
    store.resolvePermission(requestId);
    send({ type: 'permission:respond', requestId, decision: 'deny', message });
  }

  function interrupt() {
    send({ type: 'session:interrupt' });
  }

  function setPermissionMode(mode: 'default' | 'acceptEdits' | 'plan') {
    send({ type: 'session:setPermissionMode', mode });
  }

  function setModel(model: string) {
    send({ type: 'session:setModel', model });
  }

  function cleanup() {
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    if (ws) { ws.close(); ws = null; }
  }

  function disconnect() {
    cleanup();
    connectionState.value = 'disconnected';
    store.reset();
  }

  onUnmounted(disconnect);

  return {
    connectionState,
    connect, disconnect, send,
    startSession, resumeSession, sendMessage,
    approvePermission, denyPermission,
    interrupt, setPermissionMode, setModel,
  };
}
