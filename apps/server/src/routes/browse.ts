import type { FastifyInstance } from 'fastify';
import { readdir, stat } from 'fs/promises';
import { join, resolve } from 'path';
import { homedir } from 'os';

export function registerBrowseRoutes(app: FastifyInstance): void {
  app.get<{ Querystring: { path?: string } }>('/api/browse', async (request, reply) => {
    const raw = request.query.path || '~';
    const expanded = raw.replace(/^~/, homedir());
    const target = resolve(expanded);

    // Security: ensure we stay under the user's home directory or common dev paths
    const home = homedir();
    if (!target.startsWith(home) && !target.startsWith('/tmp')) {
      return reply.code(403).send({ error: 'Access restricted to home directory' });
    }

    try {
      const info = await stat(target);
      if (!info.isDirectory()) {
        return reply.code(400).send({ error: 'Path is not a directory' });
      }

      const entries = await readdir(target, { withFileTypes: true });
      const dirs = entries
        .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((e) => ({
          name: e.name,
          path: join(target, e.name),
        }));

      return {
        current: target,
        parent: target !== home ? resolve(target, '..') : null,
        directories: dirs,
      };
    } catch {
      return reply.code(404).send({ error: 'Directory not found' });
    }
  });
}
