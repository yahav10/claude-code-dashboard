import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'node20',
  platform: 'node',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  splitting: false,
  // Bundle workspace packages into the CLI
  noExternal: [
    '@csi/server',
    '@csi/shared-types',
    '@csi/session-parser',
    '@csi/insights-engine',
    '@csi/cost-engine',
  ],
  // Keep npm packages as runtime dependencies (not bundled)
  // Fastify ecosystem uses CJS internally and doesn't bundle cleanly into ESM
  external: [
    'better-sqlite3',
    'fastify',
    '@fastify/static',
    '@fastify/websocket',
    'chokidar',
    'commander',
    'open',
    'zod',
    '@anthropic-ai/claude-agent-sdk',
  ],
});
