const app = require('./app');
const config = require('./config');
const { connectDB, disconnectDB } = require('./config/db');

let server;

// Connect to the database before binding the HTTP server to its configured port.
const start = async () => {
  await connectDB(); // start accepting requests only after the DB is ready
  server = app.listen(
    config.port,
    // Report the configured environment and port after the HTTP listener is ready.
    () => console.log(`Server running in ${config.env} mode on port ${config.port}`),
  );
};

// Graceful shutdown: finish open requests, then close the DB
// Stop accepting requests, close the database, and exit after a termination signal.
const shutdown = (signal) => {
  console.log(`${signal} received, shutting down...`);
  if (!server) return process.exit(0);
  // Close the database after all active HTTP requests have finished.
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
};

// Start graceful shutdown when the process receives Ctrl+C.
process.on('SIGINT', () => shutdown('SIGINT'));
// Start graceful shutdown when the process is asked to terminate.
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Log unhandled promise rejections and attempt a graceful shutdown.
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
  shutdown('unhandledRejection');
});

// Log uncaught exceptions and exit because the process state may be unsafe.
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);
});

start();
