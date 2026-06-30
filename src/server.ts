import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`\n🚀  TikTok Shop Discovery API`);
  console.log(`   Environment : ${env.nodeEnv}`);
  console.log(`   Listening   : http://localhost:${env.port}`);
  console.log(`   Health      : http://localhost:${env.port}/health`);
  console.log(`   Products    : http://localhost:${env.port}/api/products\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received — shutting down gracefully.');
  server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
  console.log('SIGINT received — shutting down gracefully.');
  server.close(() => process.exit(0));
});

export default server;
