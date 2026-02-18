import type { FastifyInstance } from 'fastify';
import { watch } from 'chokidar';
import { homedir } from 'os';
import { resolve } from 'path';

interface SSEClient {
  id: string;
  reply: { raw: { write: (data: string) => boolean; end: () => void } };
}

export function registerLiveRoutes(app: FastifyInstance): void {
  const clients = new Map<string, SSEClient>();
  let watcher: ReturnType<typeof watch> | null = null;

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

  function startWatcher(): void {
    if (watcher) return;

    const projectsDir = resolve(homedir(), '.claude', 'projects');
    watcher = watch(projectsDir, {
      ignored: /(^|[/\\])\../,
      persistent: true,
      depth: 10,
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 100 },
    });

    watcher.on('change', (filePath: string) => {
      if (filePath.endsWith('.jsonl')) {
        broadcast('file:changed', { filePath, timestamp: new Date().toISOString() });
      }
    });

    watcher.on('add', (filePath: string) => {
      if (filePath.endsWith('.jsonl')) {
        broadcast('file:added', { filePath, timestamp: new Date().toISOString() });
      }
    });
  }

  function stopWatcher(): void {
    if (watcher && clients.size === 0) {
      watcher.close();
      watcher = null;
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

    // Send initial heartbeat
    reply.raw.write(`event: connected\ndata: ${JSON.stringify({ clientId })}\n\n`);

    clients.set(clientId, { id: clientId, reply });
    startWatcher();

    // Heartbeat every 30s to keep connection alive
    const heartbeat = setInterval(() => {
      try {
        reply.raw.write(`: heartbeat\n\n`);
      } catch {
        clearInterval(heartbeat);
        clients.delete(clientId);
        stopWatcher();
      }
    }, 30_000);

    request.raw.on('close', () => {
      clearInterval(heartbeat);
      clients.delete(clientId);
      stopWatcher();
    });

    // Don't end the response — SSE keeps it open
    await new Promise(() => {});
  });
}
