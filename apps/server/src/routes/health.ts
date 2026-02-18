import type { FastifyInstance } from 'fastify';
import type Database from 'better-sqlite3';

export function registerHealthRoutes(app: FastifyInstance, db: Database.Database): void {
  app.get('/api/health', async () => {
    const row = db.prepare('SELECT COUNT(*) as count FROM sessions').get() as { count: number };
    return {
      status: 'ok',
      sessions: row.count,
      indexedAt: new Date().toISOString(),
    };
  });
}
