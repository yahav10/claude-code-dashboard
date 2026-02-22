import type { FastifyInstance } from 'fastify';
import { openSync, readSync, closeSync, statSync, readdirSync } from 'fs';
import { homedir } from 'os';
import { resolve, basename, dirname, join } from 'path';
import { redactPII } from '../middleware/pii-detector.js';

interface SSEClient {
  id: string;
  reply: { raw: { write: (data: string) => boolean; end: () => void } };
}

interface SessionTracker {
  sessionId: string;
  projectPath: string;
  messageCount: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  toolCalls: number;
  lastActivity: number;
}

const IDLE_TIMEOUT_MS = 60_000;
const POLL_INTERVAL_MS = 1_500;

export function registerLiveRoutes(app: FastifyInstance): void {
  const clients = new Map<string, SSEClient>();

  // Track byte offsets for tailing files
  const fileOffsets = new Map<string, number>();
  // Track active sessions
  const activeSessions = new Map<string, SessionTracker>();
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  function broadcast(event: string, data: unknown): void {
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const [id, client] of clients) {
      try {
        client.reply.raw.write(message);
      } catch {
        clients.delete(id);
      }
    }
  }

  function getOrCreateSession(filePath: string): SessionTracker {
    const sessionId = basename(filePath, '.jsonl');
    let session = activeSessions.get(sessionId);
    if (!session) {
      const projectsDir = resolve(homedir(), '.claude', 'projects');
      const relDir = dirname(filePath).replace(projectsDir, '').replace(/^\//, '');
      session = {
        sessionId,
        projectPath: relDir || 'unknown',
        messageCount: 0,
        inputTokens: 0,
        outputTokens: 0,
        costUsd: 0,
        toolCalls: 0,
        lastActivity: Date.now(),
      };
      activeSessions.set(sessionId, session);
    }
    session.lastActivity = Date.now();
    return session;
  }

  function readNewLines(filePath: string): string[] {
    let currentSize: number;
    try {
      currentSize = statSync(filePath).size;
    } catch {
      return [];
    }

    const prevOffset = fileOffsets.get(filePath) ?? currentSize;
    if (currentSize <= prevOffset) {
      fileOffsets.set(filePath, currentSize);
      return [];
    }

    try {
      const buffer = Buffer.alloc(currentSize - prevOffset);
      const fd = openSync(filePath, 'r');
      readSync(fd, buffer, 0, buffer.length, prevOffset);
      closeSync(fd);
      fileOffsets.set(filePath, currentSize);

      return buffer
        .toString('utf-8')
        .split('\n')
        .filter((line: string) => line.trim().length > 0);
    } catch {
      return [];
    }
  }

  function estimateCost(inputTokens: number, outputTokens: number, model: string): number {
    let inputRate = 3;
    let outputRate = 15;
    if (/opus/i.test(model)) { inputRate = 15; outputRate = 75; }
    else if (/haiku/i.test(model)) { inputRate = 0.8; outputRate = 4; }
    return (inputTokens / 1_000_000) * inputRate + (outputTokens / 1_000_000) * outputRate;
  }

  function processFileChange(filePath: string): void {
    const newLines = readNewLines(filePath);
    if (newLines.length === 0) return;

    console.log(`[live] ${basename(filePath)} — ${newLines.length} new lines`);
    const session = getOrCreateSession(filePath);

    for (const line of newLines) {
      let record: Record<string, unknown>;
      try {
        const cleaned = line.charCodeAt(0) === 0xfeff ? line.slice(1) : line;
        record = JSON.parse(cleaned);
      } catch {
        continue;
      }

      const type = record.type as string | undefined;
      if (!type) continue;

      if (type === 'user') {
        session.messageCount++;
        const msg = record.message as { content?: unknown } | undefined;
        let content = '';
        if (msg?.content) {
          if (typeof msg.content === 'string') {
            content = msg.content;
          } else if (Array.isArray(msg.content)) {
            content = msg.content
              .filter((b: Record<string, unknown>) => b.type === 'text')
              .map((b: Record<string, unknown>) => b.text as string)
              .join(' ');
          }
        }
        broadcast('message:new', {
          type: 'user',
          content: redactPII(content.slice(0, 200)),
          sessionId: session.sessionId,
        });
      } else if (type === 'assistant') {
        session.messageCount++;
        const msg = record.message as Record<string, unknown> | undefined;
        const usage = msg?.usage as Record<string, number> | undefined;
        const model = (msg?.model as string) ?? 'unknown';
        let msgCostUsd = 0;
        const inputTokens = usage?.input_tokens ?? 0;
        const outputTokens = usage?.output_tokens ?? 0;

        if (usage) {
          session.inputTokens += inputTokens;
          session.outputTokens += outputTokens;
          msgCostUsd = estimateCost(inputTokens, outputTokens, model);
          session.costUsd += msgCostUsd;
        }

        const contentBlocks = Array.isArray(msg?.content) ? (msg.content as Array<Record<string, unknown>>) : [];
        const toolUseBlocks = contentBlocks.filter((b) => b.type === 'tool_use');
        session.toolCalls += toolUseBlocks.length;

        const textBlocks = contentBlocks.filter((b) => b.type === 'text');
        const textPreview = textBlocks.length > 0
          ? redactPII(String(textBlocks[0].text ?? '').slice(0, 200))
          : `[${model}]`;

        broadcast('message:new', {
          type: 'assistant',
          content: textPreview,
          model,
          inputTokens,
          outputTokens,
          costUsd: msgCostUsd,
          sessionId: session.sessionId,
        });

        for (const block of toolUseBlocks) {
          if (block.name === 'TodoWrite') {
            const input = block.input as { todos?: Array<{ content: string; status: string }> } | undefined;
            if (input?.todos) {
              broadcast('todos:updated', {
                sessionId: session.sessionId,
                todos: input.todos.map((t) => ({
                  content: t.content,
                  status: t.status,
                })),
              });
            }
          }
        }
      } else if (type === 'tool_use') {
        session.toolCalls++;
        broadcast('message:new', {
          type: 'tool_use',
          content: `[${record.toolName as string}]`,
          sessionId: session.sessionId,
        });
      } else if (type === 'tool_result') {
        const result = record.result;
        const toolName = record.toolName as string;
        const preview = typeof result === 'string'
          ? redactPII(result.slice(0, 120))
          : `[${toolName} result]`;
        broadcast('message:new', {
          type: record.isError ? 'tool_error' : 'tool_result',
          content: preview,
          sessionId: session.sessionId,
        });
      }
    }

    broadcast('session:active', {
      sessionId: session.sessionId,
      projectPath: session.projectPath,
      messageCount: session.messageCount,
      tokenCount: session.inputTokens + session.outputTokens,
      costUsd: session.costUsd,
    });

    broadcast('stats:tick', {
      sessionId: session.sessionId,
      messageCount: session.messageCount,
      tokensIn: session.inputTokens,
      tokensOut: session.outputTokens,
      costUsd: session.costUsd,
      toolCalls: session.toolCalls,
    });
  }

  // Recursively find all .jsonl files
  function findJsonlFiles(dir: string, depth = 0): string[] {
    if (depth > 10) return [];
    const results: string[] = [];
    try {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith('.')) continue;
        const fullPath = join(dir, entry.name);
        if (entry.isDirectory()) {
          results.push(...findJsonlFiles(fullPath, depth + 1));
        } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
          results.push(fullPath);
        }
      }
    } catch {
      // skip inaccessible directories
    }
    return results;
  }

  function pollForChanges(): void {
    const projectsDir = resolve(homedir(), '.claude', 'projects');
    try {
      statSync(projectsDir);
    } catch {
      return;
    }

    const jsonlFiles = findJsonlFiles(projectsDir);
    for (const filePath of jsonlFiles) {
      try {
        const currentSize = statSync(filePath).size;
        const prevSize = fileOffsets.get(filePath);

        if (prevSize === undefined) {
          // First time seeing this file — record current size, skip history
          fileOffsets.set(filePath, currentSize);
          continue;
        }

        if (currentSize > prevSize) {
          processFileChange(filePath);
        }
      } catch {
        // skip unreadable files
      }
    }

    // Check for idle sessions
    const now = Date.now();
    for (const [sessionId, session] of activeSessions) {
      if (now - session.lastActivity > IDLE_TIMEOUT_MS) {
        broadcast('session:idle', {
          sessionId: session.sessionId,
          projectPath: session.projectPath,
          messageCount: session.messageCount,
          tokenCount: session.inputTokens + session.outputTokens,
          costUsd: session.costUsd,
        });
        activeSessions.delete(sessionId);
      }
    }
  }

  function startPolling(): void {
    if (pollTimer) return;
    const projectsDir = resolve(homedir(), '.claude', 'projects');
    console.log(`[live] Starting poll loop on: ${projectsDir} (every ${POLL_INTERVAL_MS}ms)`);
    pollForChanges(); // initial scan to record file sizes
    pollTimer = setInterval(pollForChanges, POLL_INTERVAL_MS);
  }

  function stopPolling(): void {
    if (pollTimer && clients.size === 0) {
      console.log('[live] Stopping poll loop (no clients)');
      clearInterval(pollTimer);
      pollTimer = null;
      fileOffsets.clear();
      activeSessions.clear();
    }
  }

  app.get('/api/live', async (request, reply) => {
    const clientId = Math.random().toString(36).slice(2);

    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    reply.raw.write(`event: connected\ndata: ${JSON.stringify({ clientId })}\n\n`);

    clients.set(clientId, { id: clientId, reply });
    startPolling();

    const heartbeat = setInterval(() => {
      try {
        reply.raw.write(`: heartbeat\n\n`);
      } catch {
        clearInterval(heartbeat);
        clients.delete(clientId);
        stopPolling();
      }
    }, 30_000);

    request.raw.on('close', () => {
      clearInterval(heartbeat);
      clients.delete(clientId);
      stopPolling();
    });

    await new Promise(() => {});
  });
}
