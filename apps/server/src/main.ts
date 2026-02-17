import { buildApp } from './app.js';

const app = buildApp();

try {
  await app.listen({ port: 3838, host: '127.0.0.1' });
  console.log('Server listening on http://127.0.0.1:3838');
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
