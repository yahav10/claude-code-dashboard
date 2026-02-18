import Fastify, { type FastifyInstance } from 'fastify';
import type Database from 'better-sqlite3';
import { createQueries } from './db/queries.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerSessionRoutes } from './routes/sessions.js';
import { registerStatsRoutes } from './routes/stats.js';
import { registerInsightsRoutes } from './routes/insights.js';
import { registerExportRoutes } from './routes/export.js';
import { registerLiveRoutes } from './routes/live.js';

export interface AppOptions {
  staticDir?: string;
  logger?: boolean;
  db?: Database.Database;
}

export function buildApp(options: AppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? true });

  // Security: localhost-only CSP headers
  app.addHook('onRequest', async (_request, reply) => {
    reply.header(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'"
    );
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
  });

  // Register API routes if db is provided
  if (options.db) {
    const queries = createQueries(options.db);
    registerHealthRoutes(app, options.db);
    registerSessionRoutes(app, queries);
    registerStatsRoutes(app, queries, options.db);
    registerInsightsRoutes(app, options.db);
    registerExportRoutes(app, options.db);
  }

  registerLiveRoutes(app);

  return app;
}
