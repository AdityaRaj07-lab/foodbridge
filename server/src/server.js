import app from './app.js';
import env from './config/env.js';
import logger from './utils/logger.js';
import { initScheduledJobs } from './jobs/index.js';

const PORT = env.PORT || 5000;

const server = app.listen(PORT, () => {
  logger.info(`🚀 FoodBridge Server listening on port ${PORT} [${env.NODE_ENV}]`);
  logger.info(`📍 Base city: Jaipur, Rajasthan | Health: http://localhost:${PORT}/health`);
  initScheduledJobs();
});

// Graceful shutdown handling
const handleShutdown = (signal) => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

export default server;
