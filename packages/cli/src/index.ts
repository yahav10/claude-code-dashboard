#!/usr/bin/env node
import { Command } from 'commander';
import { resolve, dirname } from 'path';
import { homedir } from 'os';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { installNetworkGuard } from '@csi/server/src/middleware/network-guard.js';
import { buildApp } from '@csi/server/src/app.js';
import { getDatabase, closeDatabase } from '@csi/server/src/db/connection.js';
import { runFullIndex } from '@csi/server/src/services/indexer.js';
import { printBanner } from './banner.js';

// Install network guard before anything else can make connections
installNetworkGuard();

const program = new Command()
  .name('claude-code-insights')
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
      // 3. Initialize database and run indexing
      const db = getDatabase();

      console.log('Indexing sessions...');
      const progress = await runFullIndex(db, (p: { processed: number; total: number; skipped: number; errors: number }) => {
        if (p.processed % 50 === 0 || p.processed === p.total) {
          process.stdout.write(`\r  ${p.processed}/${p.total} files processed`);
        }
      });
      console.log(''); // newline after progress

      // 4. Resolve web dist directory for static serving
      const selfDir = dirname(fileURLToPath(import.meta.url));
      // When published via npm: dist/web/ (copied by build script)
      // In workspace dev: ../../apps/web/dist
      const webDistPublished = resolve(selfDir, 'web');
      const webDistDev = resolve(selfDir, '../../apps/web/dist');
      const staticDir = existsSync(webDistPublished) ? webDistPublished : existsSync(webDistDev) ? webDistDev : undefined;

      // 5. Start server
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

      // 6. Print banner
      printBanner({
        port,
        privacyMode: options.privacyMode !== false,
        scanDir,
        sessionsIndexed: progress.processed - progress.skipped,
      });

      // 7. Open browser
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
