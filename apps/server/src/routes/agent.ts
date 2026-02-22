import type { FastifyInstance } from 'fastify';
import type { WebSocket } from '@fastify/websocket';
import {
  query as sdkQuery,
  type SDKMessage,
  type SDKUserMessage,
  type PermissionResult,
  type Query,
} from '@anthropic-ai/claude-agent-sdk';
import type {
  ClientMessage,
  ServerMessage,
  RiskLevel,
} from '@csi/shared-types';
import { redactPII } from '../middleware/pii-detector.js';

// ─── Per-connection session state ──────────────────────────────────

interface PendingUserMessage {
  resolve: (msg: SDKUserMessage) => void;
}

interface PendingPermission {
  requestId: string;
  resolve: (result: PermissionResult) => void;
}

interface ActiveSession {
  sessionId: string | null;
  queryInstance: Query | null;
  abortController: AbortController;
  userMessageQueue: PendingUserMessage[];
  pendingPermission: PendingPermission | null;
  terminated: boolean;
}

// ─── Helpers ───────────────────────────────────────────────────────

function classifyToolRisk(toolName: string): RiskLevel {
  const readOnly = ['Read', 'Glob', 'Grep', 'WebSearch', 'WebFetch', 'TodoWrite', 'AskUserQuestion', 'EnterPlanMode', 'ExitPlanMode'];
  const medium = ['Edit', 'Write', 'NotebookEdit'];
  if (readOnly.includes(toolName)) return 'low';
  if (medium.includes(toolName)) return 'medium';
  return 'high';
}

function send(ws: WebSocket, msg: ServerMessage): void {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function sendState(ws: WebSocket, state: ServerMessage extends { type: 'session:state' } ? ServerMessage : never): void;
function sendState(ws: WebSocket, state: string): void {
  send(ws, { type: 'session:state', state: state as ServerMessage extends { type: 'session:state' } ? never : string } as unknown as ServerMessage);
}

// ─── Streaming input generator ─────────────────────────────────────

async function* createUserMessageStream(
  session: ActiveSession,
  initialPrompt: string,
  sessionId: string,
): AsyncGenerator<SDKUserMessage> {
  // Yield the initial prompt as the first user message
  yield {
    type: 'user' as const,
    message: { role: 'user' as const, content: initialPrompt },
    parent_tool_use_id: null,
    session_id: sessionId,
  };

  // Then wait for subsequent messages from the WebSocket
  while (!session.terminated && !session.abortController.signal.aborted) {
    const msg = await new Promise<SDKUserMessage | null>((resolve) => {
      if (session.terminated) { resolve(null); return; }
      session.userMessageQueue.push({ resolve: resolve as (msg: SDKUserMessage) => void });
    });
    if (!msg) break;
    yield msg;
  }
}

// ─── Cost estimation ───────────────────────────────────────────────

function estimateCost(inputTokens: number, outputTokens: number, model: string): number {
  let inputRate = 3;
  let outputRate = 15;
  if (/opus/i.test(model)) { inputRate = 15; outputRate = 75; }
  else if (/haiku/i.test(model)) { inputRate = 0.8; outputRate = 4; }
  return (inputTokens / 1_000_000) * inputRate + (outputTokens / 1_000_000) * outputRate;
}

// ─── Process SDK messages ──────────────────────────────────────────

function processSDKMessage(ws: WebSocket, session: ActiveSession, msg: SDKMessage): void {
  switch (msg.type) {
    case 'system': {
      if ('subtype' in msg && msg.subtype === 'init') {
        const initMsg = msg as SDKMessage & { type: 'system'; subtype: 'init' };
        session.sessionId = initMsg.session_id;
        send(ws, {
          type: 'session:init',
          sessionId: initMsg.session_id,
          model: initMsg.model,
          permissionMode: initMsg.permissionMode,
          tools: initMsg.tools,
          cwd: initMsg.cwd,
        });
        send(ws, { type: 'session:state', state: 'waiting_for_input' });
      }
      break;
    }

    case 'assistant': {
      const assistantMsg = msg as SDKMessage & { type: 'assistant' };
      const betaMsg = assistantMsg.message as Record<string, unknown>;
      const contentBlocks = (betaMsg.content as Array<Record<string, unknown>>) ?? [];
      const usage = betaMsg.usage as Record<string, number> | undefined;
      const model = (betaMsg.model as string) ?? '';

      // Extract text and thinking blocks
      const content: Array<{ type: string; text: string }> = [];
      const toolUseBlocks: Array<Record<string, unknown>> = [];

      for (const block of contentBlocks) {
        if (block.type === 'text') {
          content.push({ type: 'text', text: block.text as string });
        } else if (block.type === 'thinking') {
          content.push({ type: 'thinking', text: block.thinking as string });
        } else if (block.type === 'tool_use') {
          toolUseBlocks.push(block);
        }
      }

      const inputTokens = usage?.input_tokens ?? 0;
      const outputTokens = usage?.output_tokens ?? 0;

      if (content.length > 0) {
        send(ws, {
          type: 'assistant:message',
          uuid: assistantMsg.uuid,
          content,
          model,
          inputTokens,
          outputTokens,
          costUsd: estimateCost(inputTokens, outputTokens, model),
        });
      }

      // Send tool_use blocks (redact PII from inputs)
      for (const block of toolUseBlocks) {
        const rawInput = block.input;
        const sanitizedInput = typeof rawInput === 'string'
          ? redactPII(rawInput)
          : JSON.parse(redactPII(JSON.stringify(rawInput)));
        send(ws, {
          type: 'tool:use',
          toolUseId: block.id as string,
          toolName: block.name as string,
          input: sanitizedInput,
          uuid: assistantMsg.uuid,
        });
      }

      send(ws, { type: 'session:state', state: 'executing' });
      break;
    }

    case 'stream_event': {
      const partial = msg as SDKMessage & { type: 'stream_event' };
      const rawEvent = partial.event as Record<string, unknown>;

      send(ws, {
        type: 'assistant:partial',
        uuid: partial.uuid,
        event: {
          type: rawEvent.type as string,
          index: rawEvent.index as number | undefined,
          content_block: rawEvent.content_block as { type: string; text?: string } | undefined,
          delta: rawEvent.delta as { type: string; text?: string } | undefined,
        },
      });
      break;
    }

    case 'result': {
      const resultMsg = msg as SDKMessage & { type: 'result' };
      const r = resultMsg as Record<string, unknown>;
      send(ws, {
        type: 'session:result',
        subtype: r.subtype as string,
        result: r.result as string | undefined,
        totalCostUsd: r.total_cost_usd as number,
        durationMs: r.duration_ms as number,
        numTurns: r.num_turns as number,
      });
      send(ws, { type: 'session:state', state: 'completed' });
      break;
    }

    // Ignore other message types (user replays, status, hooks, etc.)
    default:
      break;
  }
}

// ─── Route registration ────────────────────────────────────────────

export function registerAgentRoutes(app: FastifyInstance): void {

  // REST: Available models (fetched via a quick query)
  app.get('/api/agent/models', async () => {
    return {
      models: [
        { value: 'claude-sonnet-4-5-20250929', displayName: 'Claude Sonnet 4.5' },
        { value: 'claude-opus-4-6', displayName: 'Claude Opus 4.6' },
        { value: 'claude-haiku-4-5-20251001', displayName: 'Claude Haiku 4.5' },
      ],
    };
  });

  // WebSocket: Interactive session control
  app.get('/api/agent/ws', { websocket: true }, (socket: WebSocket) => {
    const session: ActiveSession = {
      sessionId: null,
      queryInstance: null,
      abortController: new AbortController(),
      userMessageQueue: [],
      pendingPermission: null,
      terminated: false,
    };

    console.log('[agent] WebSocket client connected');

    socket.on('message', (raw: Buffer | string) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(typeof raw === 'string' ? raw : raw.toString('utf-8'));
      } catch {
        send(socket, { type: 'session:error', message: 'Invalid JSON', recoverable: true });
        return;
      }

      handleClientMessage(socket, session, msg);
    });

    socket.on('close', () => {
      console.log('[agent] WebSocket client disconnected');
      terminateSession(session);
    });

    socket.on('error', (err: Error) => {
      console.error('[agent] WebSocket error:', err.message);
      terminateSession(session);
    });
  });
}

// ─── Client message handlers ───────────────────────────────────────

function handleClientMessage(ws: WebSocket, session: ActiveSession, msg: ClientMessage): void {
  switch (msg.type) {
    case 'ping':
      send(ws, { type: 'pong' });
      break;

    case 'session:start':
      startSession(ws, session, {
        projectPath: msg.projectPath,
        model: msg.model,
        permissionMode: msg.permissionMode,
        prompt: msg.prompt,
      });
      break;

    case 'session:resume':
      resumeSession(ws, session, msg.sessionId, msg.prompt);
      break;

    case 'user:message':
      handleUserMessage(ws, session, msg.text);
      break;

    case 'permission:respond':
      handlePermissionResponse(session, msg.requestId, msg.decision, msg.message);
      break;

    case 'session:interrupt':
      handleInterrupt(ws, session);
      break;

    case 'session:setPermissionMode':
      handleSetPermissionMode(ws, session, msg.mode);
      break;

    case 'session:setModel':
      handleSetModel(ws, session, msg.model);
      break;
  }
}

async function startSession(
  ws: WebSocket,
  session: ActiveSession,
  config: { projectPath: string; model?: string; permissionMode: string; prompt: string },
): Promise<void> {
  if (session.queryInstance) {
    send(ws, { type: 'session:error', message: 'Session already active', recoverable: true });
    return;
  }

  send(ws, { type: 'session:state', state: 'executing' });
  session.abortController = new AbortController();
  session.terminated = false;

  // We need a placeholder sessionId for the initial message stream.
  // The real one comes from the SDK init message.
  const placeholderId = 'pending';

  try {
    const q = sdkQuery({
      prompt: createUserMessageStream(session, config.prompt, placeholderId),
      options: {
        cwd: config.projectPath,
        model: config.model,
        permissionMode: config.permissionMode as 'default' | 'acceptEdits' | 'plan',
        abortController: session.abortController,
        includePartialMessages: true,
        canUseTool: async (toolName: string, input: Record<string, unknown>) => {
          return handleCanUseTool(ws, session, toolName, input);
        },
      },
    });

    session.queryInstance = q;

    // Iterate the async generator in the background
    iterateQuery(ws, session, q).catch((err) => {
      if (!session.terminated) {
        send(ws, { type: 'session:error', message: err.message ?? 'Unknown error', recoverable: false });
        send(ws, { type: 'session:state', state: 'error' });
      }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    send(ws, { type: 'session:error', message, recoverable: false });
    send(ws, { type: 'session:state', state: 'error' });
  }
}

async function resumeSession(
  ws: WebSocket,
  session: ActiveSession,
  sessionId: string,
  prompt?: string,
): Promise<void> {
  if (session.queryInstance) {
    send(ws, { type: 'session:error', message: 'Session already active', recoverable: true });
    return;
  }

  send(ws, { type: 'session:state', state: 'executing' });
  session.abortController = new AbortController();
  session.terminated = false;

  try {
    const promptText = prompt || 'Continue where we left off.';
    const q = sdkQuery({
      prompt: createUserMessageStream(session, promptText, sessionId),
      options: {
        resume: sessionId,
        abortController: session.abortController,
        includePartialMessages: true,
        canUseTool: async (toolName: string, input: Record<string, unknown>) => {
          return handleCanUseTool(ws, session, toolName, input);
        },
      },
    });

    session.queryInstance = q;

    iterateQuery(ws, session, q).catch((err) => {
      if (!session.terminated) {
        send(ws, { type: 'session:error', message: err.message ?? 'Unknown error', recoverable: false });
        send(ws, { type: 'session:state', state: 'error' });
      }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    send(ws, { type: 'session:error', message, recoverable: false });
    send(ws, { type: 'session:state', state: 'error' });
  }
}

async function iterateQuery(ws: WebSocket, session: ActiveSession, q: Query): Promise<void> {
  try {
    for await (const msg of q) {
      if (session.terminated) break;
      processSDKMessage(ws, session, msg);
    }
  } finally {
    session.queryInstance = null;
    if (!session.terminated) {
      send(ws, { type: 'session:state', state: 'idle' });
    }
  }
}

function handleUserMessage(ws: WebSocket, session: ActiveSession, text: string): void {
  if (!session.queryInstance) {
    send(ws, { type: 'session:error', message: 'No active session', recoverable: true });
    return;
  }

  const waiter = session.userMessageQueue.shift();
  if (waiter) {
    send(ws, { type: 'session:state', state: 'executing' });
    waiter.resolve({
      type: 'user' as const,
      message: { role: 'user' as const, content: text },
      parent_tool_use_id: null,
      session_id: session.sessionId ?? '',
    });
  } else {
    send(ws, { type: 'session:error', message: 'Agent is not waiting for input', recoverable: true });
  }
}

async function handleCanUseTool(
  ws: WebSocket,
  session: ActiveSession,
  toolName: string,
  input: Record<string, unknown>,
): Promise<PermissionResult> {
  const requestId = Math.random().toString(36).slice(2);

  const sanitizedInput = JSON.parse(redactPII(JSON.stringify(input)));
  send(ws, {
    type: 'permission:request',
    requestId,
    toolName,
    input: sanitizedInput,
    riskLevel: classifyToolRisk(toolName),
  });
  send(ws, { type: 'session:state', state: 'waiting_for_approval' });

  return new Promise<PermissionResult>((resolve) => {
    session.pendingPermission = { requestId, resolve };
  });
}

function handlePermissionResponse(
  session: ActiveSession,
  requestId: string,
  decision: 'allow' | 'deny',
  message?: string,
): void {
  if (!session.pendingPermission || session.pendingPermission.requestId !== requestId) {
    return;
  }

  const { resolve } = session.pendingPermission;
  session.pendingPermission = null;

  if (decision === 'allow') {
    resolve({ behavior: 'allow' });
  } else {
    resolve({ behavior: 'deny', message: message ?? 'User denied this action' });
  }
}

async function handleInterrupt(ws: WebSocket, session: ActiveSession): Promise<void> {
  if (session.queryInstance) {
    try {
      await session.queryInstance.interrupt();
      send(ws, { type: 'session:state', state: 'waiting_for_input' });
    } catch {
      // Ignore interrupt errors
    }
  }
}

async function handleSetPermissionMode(
  ws: WebSocket,
  session: ActiveSession,
  mode: string,
): Promise<void> {
  if (session.queryInstance) {
    try {
      await session.queryInstance.setPermissionMode(mode as 'default' | 'acceptEdits' | 'plan');
    } catch (err) {
      send(ws, { type: 'session:error', message: `Failed to set permission mode: ${err}`, recoverable: true });
    }
  }
}

async function handleSetModel(
  ws: WebSocket,
  session: ActiveSession,
  model: string,
): Promise<void> {
  if (session.queryInstance) {
    try {
      await session.queryInstance.setModel(model);
    } catch (err) {
      send(ws, { type: 'session:error', message: `Failed to set model: ${err}`, recoverable: true });
    }
  }
}

function terminateSession(session: ActiveSession): void {
  session.terminated = true;
  session.abortController.abort();

  // Resolve any pending promises to unblock
  for (const waiter of session.userMessageQueue) {
    waiter.resolve(null as unknown as SDKUserMessage);
  }
  session.userMessageQueue = [];

  if (session.pendingPermission) {
    session.pendingPermission.resolve({ behavior: 'deny', message: 'Session terminated' });
    session.pendingPermission = null;
  }

  if (session.queryInstance) {
    try { session.queryInstance.close(); } catch { /* ignore */ }
    session.queryInstance = null;
  }
}
