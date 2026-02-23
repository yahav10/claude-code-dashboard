import Fastify, { type FastifyInstance } from 'fastify';
import fastifyStatic from '@fastify/static';
import fastifyWebsocket from '@fastify/websocket';
import { readFileSync } from 'fs';
import { join } from 'path';
import type Database from 'better-sqlite3';
import { createQueries } from './db/queries.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerSessionRoutes } from './routes/sessions.js';
import { registerStatsRoutes } from './routes/stats.js';
import { registerInsightsRoutes } from './routes/insights.js';
import { registerExportRoutes } from './routes/export.js';
import { registerLiveRoutes } from './routes/live.js';
import { registerAgentRoutes } from './routes/agent.js';
import { registerBrowseRoutes } from './routes/browse.js';
import { registerPrivacyMiddleware } from './middleware/privacy.js';

export interface AppOptions {
  staticDir?: string;
  logger?: boolean;
  db?: Database.Database;
  privacyMode?: boolean;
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

  // Privacy middleware: PII redaction on API responses
  registerPrivacyMiddleware(app, {
    enabled: options.privacyMode !== false,
    redactPII: true,
    hashPaths: false,
    redactContent: false,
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
  registerBrowseRoutes(app);

  // WebSocket support for interactive agent control
  // Agent routes must be registered INSIDE the websocket plugin scope
  // so the onRoute hook is active when the websocket route is defined.
  app.register(async (instance) => {
    await instance.register(fastifyWebsocket);
    registerAgentRoutes(instance);
  });

  // Serve static files and SPA fallback in production
  if (options.staticDir) {
    app.register(fastifyStatic, {
      root: options.staticDir,
      prefix: '/',
      decorateReply: false,
    });

    // SPA fallback: serve index.html for non-API GET requests
    app.setNotFoundHandler((request, reply) => {
      if (request.method === 'GET' && !request.url.startsWith('/api')) {
        const indexHtml = readFileSync(join(options.staticDir!, 'index.html'), 'utf-8');
        reply.type('text/html').send(indexHtml);
      } else {
        reply.code(404).send({ error: 'Not Found' });
      }
    });
  }

  return app;
}
