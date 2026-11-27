const app = require('./app');
const config = require('./config');
const { connectDB, disconnectDB } = require('./config/db');

let server;

const start = async () => {
  await connectDB(); // start accepting requests only after the DB is ready
  server = app.listen(config.port, () => {
    console.log(`Server running in ${config.env} mode on port ${config.port}`);
  });
};

// Graceful shutdown: finish open requests, then close the DB
const shutdown = (signal) => {
  console.log(`${signal} received, shutting down...`);
  if (!server) return process.exit(0);
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
  shutdown('unhandledRejection');
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);
});

start();
