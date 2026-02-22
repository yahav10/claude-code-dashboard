import { installNetworkGuard } from './middleware/network-guard.js';
installNetworkGuard();

import { buildApp } from './app.js';
import { getDatabase, closeDatabase } from './db/connection.js';
import { runFullIndex } from './services/indexer.js';

const db = getDatabase();

// Run initial indexing
console.log('Starting initial index...');
const progress = await runFullIndex(db, (p) => {
  if (p.processed % 50 === 0 || p.processed === p.total) {
    console.log(`Indexing: ${p.processed}/${p.total} (${p.skipped} skipped, ${p.errors} errors)`);
  }
});
console.log(`Indexing complete: ${progress.processed} files processed, ${progress.skipped} skipped, ${progress.errors} errors`);

const app = buildApp({ db, privacyMode: process.env.CSI_PRIVACY_MODE !== 'false' });

// Graceful shutdown
const shutdown = async () => {
  console.log('Shutting down...');
  await app.close();
  closeDatabase();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

try {
  await app.listen({ port: 3838, host: '127.0.0.1' });
  console.log('Server listening on http://127.0.0.1:3838');
} catch (err) {
  app.log.error(err);
  closeDatabase();
  process.exit(1);
}
