import app from './app.js';
import { closePool } from './config/db.js';
import { env } from './config/env.js';

const server = app.listen(env.port, () => {
  console.log(`REVISEM API listening on http://localhost:${env.port} (${env.nodeEnv})`);
});

const shutdown = async (signal) => {
  console.log(`Received ${signal}. Closing HTTP server and database pool...`);
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
