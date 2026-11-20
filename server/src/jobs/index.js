import cron from 'node-cron';
import logger from '../utils/logger.js';
import { runExpireHolds } from './expireHolds.job.js';
import { runExpireListings } from './expireListings.job.js';
import { runWidenNotifications } from './widenNotifications.job.js';
import { runDeadlineReminders } from './deadlineReminders.job.js';

export { runExpireHolds, runExpireListings, runWidenNotifications, runDeadlineReminders };

/**
 * Initializes background cron jobs.
 * Runs every minute in production and development environments.
 */
export const initScheduledJobs = () => {
  if (process.env.NODE_ENV === 'test') {
    logger.info('[Jobs] Cron scheduler skipped in test environment.');
    return null;
  }

  logger.info('⏰ Initializing background cron jobs (node-cron)...');

  // Schedule to run every minute
  const task = cron.schedule('* * * * *', async () => {
    const startTime = Date.now();
    try {
      await runExpireHolds();
      await runExpireListings();
      await runWidenNotifications();
      await runDeadlineReminders();
    } catch (err) {
      logger.error('[Jobs] Unhandled error during cron execution:', err);
    } finally {
      logger.info(`[Jobs] Cron cycle completed in ${Date.now() - startTime}ms`);
    }
  });

  return task;
};
