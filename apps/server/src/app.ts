import Fastify, { type FastifyInstance } from 'fastify';

export interface AppOptions {
  staticDir?: string;
  logger?: boolean;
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

  return app;
}
