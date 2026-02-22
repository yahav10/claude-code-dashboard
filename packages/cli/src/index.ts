#!/usr/bin/env node
import { Command } from 'commander';
import { resolve, dirname } from 'path';
import { homedir } from 'os';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';

const program = new Command()
  .name('claude-code-dashboard')
  .description('Local-first analytics dashboard for Claude Code usage')
  .version('0.1.0')
  .option('--dir <path>', 'Directory to scan for Claude sessions', resolve(homedir(), '.claude'))
  .option('--port <number>', 'Server port', '3838')
  .option('--no-open', 'Do not open browser automatically')
  .option('--privacy-mode', 'Enable privacy mode (redact PII)', true)
  .action(async (options) => {
    const port = parseInt(options.port, 10);
    const scanDir = resolve(options.dir);

    // 1. Validate directory
    if (!existsSync(scanDir)) {
      console.error(`Error: Directory not found: ${scanDir}`);
      console.error('Make sure Claude Code has been used at least once to create ~/.claude/');
      process.exit(1);
    }

    // 2. Set environment variables for server
    process.env.CSI_SCAN_DIR = scanDir;
    process.env.CSI_PORT = String(port);
    if (options.privacyMode) {
      process.env.CSI_PRIVACY_MODE = 'true';
    }

    try {
      // 3. Install network guard before any other imports
      const { installNetworkGuard } = await import('@csi/server/src/middleware/network-guard.js');
      installNetworkGuard();

      // 4. Dynamic import of server (allows workspace resolution)
      const { buildApp } = await import('@csi/server/src/app.js');
      const { getDatabase, closeDatabase } = await import('@csi/server/src/db/connection.js');
      const { runFullIndex } = await import('@csi/server/src/services/indexer.js');
      const { printBanner } = await import('./banner.js');

      // 4. Initialize database and run indexing
      const db = getDatabase();

      console.log('Indexing sessions...');
      const progress = await runFullIndex(db, (p: { processed: number; total: number; skipped: number; errors: number }) => {
        if (p.processed % 50 === 0 || p.processed === p.total) {
          process.stdout.write(`\r  ${p.processed}/${p.total} files processed`);
        }
      });
      console.log(''); // newline after progress

      // 5. Resolve web dist directory for static serving
      const __filename = fileURLToPath(import.meta.url);
      const __dirname = dirname(__filename);
      // In workspace: packages/cli/dist/index.js → ../../apps/web/dist
      // When published: the web dist is bundled at ../web-dist
      const webDistDev = resolve(__dirname, '../../apps/web/dist');
      const webDistProd = resolve(__dirname, '../web-dist');
      const staticDir = existsSync(webDistDev) ? webDistDev : existsSync(webDistProd) ? webDistProd : undefined;

      // 6. Start server
      const app = buildApp({ db, logger: false, staticDir, privacyMode: options.privacyMode !== false });

      // Graceful shutdown
      const shutdown = async () => {
        console.log('\nShutting down...');
        await app.close();
        closeDatabase();
        process.exit(0);
      };
      process.on('SIGINT', shutdown);
      process.on('SIGTERM', shutdown);

      await app.listen({ port, host: '127.0.0.1' });

      // 7. Print banner
      printBanner({
        port,
        privacyMode: options.privacyMode !== false,
        scanDir,
        sessionsIndexed: progress.processed - progress.skipped,
      });

      // 8. Open browser
      if (options.open !== false) {
        const openModule = await import('open');
        await openModule.default(`http://localhost:${port}`);
      }
    } catch (err) {
      console.error('Failed to start:', err instanceof Error ? err.message : err);
      process.exit(1);
    }
  });

program.parse();
