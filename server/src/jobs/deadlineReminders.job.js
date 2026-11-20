import prisma from '../db/prisma.js';
import logger from '../utils/logger.js';

/**
 * Idempotent job: sends urgent reminders 30 minutes before safe pickup deadline
 * for donations that are scheduled/accepted but not yet collected.
 */
export const runDeadlineReminders = async (now = new Date()) => {
  logger.info('[Job:deadlineReminders] Checking for approaching pickup deadlines...');

  // Window: pickup deadline between 25 and 35 minutes from now
  const windowStart = new Date(now.getTime() + 25 * 60 * 1000);
  const windowEnd = new Date(now.getTime() + 35 * 60 * 1000);

  const pendingRequests = await prisma.donationRequest.findMany({
    where: {
      status: { in: ['ACCEPTED', 'PICKUP_SCHEDULED'] },
      listing: {
        pickupDeadline: {
          gte: windowStart,
          lte: windowEnd,
        },
      },
    },
    include: {
      listing: {
        include: {
          donorOrg: {
            include: { users: { where: { isActive: true } } },
          },
        },
      },
      recipientOrg: {
        include: {
          users: { where: { isActive: true } },
        },
      },
    },
  });

  if (pendingRequests.length === 0) {
    logger.info('[Job:deadlineReminders] No pending handovers near deadline.');
    return { remindersSent: 0 };
  }

  let remindersSent = 0;

  for (const req of pendingRequests) {
    const minutesLeft = Math.round((new Date(req.listing.pickupDeadline).getTime() - now.getTime()) / (60 * 1000));

    // 1. Notify donor users
    for (const donorUser of req.listing.donorOrg?.users || []) {
      const existing = await prisma.notification.findFirst({
        where: {
          userId: donorUser.id,
          type: 'DEADLINE_APPROACHING',
          linkPath: `/requests/${req.id}`,
        },
      });

      if (!existing) {
        await prisma.notification.create({
          data: {
            userId: donorUser.id,
            type: 'DEADLINE_APPROACHING',
            title: 'Pickup Deadline Approaching (30m)',
            body: `Safe collection deadline for "${req.listing.title}" is in ~${minutesLeft} minutes. Ensure collector is arriving.`,
            linkPath: `/requests/${req.id}`,
          },
        });
        remindersSent++;
      }
    }

    // 2. Notify recipient users
    for (const recUser of req.recipientOrg?.users || []) {
      const existing = await prisma.notification.findFirst({
        where: {
          userId: recUser.id,
          type: 'DEADLINE_APPROACHING',
          linkPath: `/requests/${req.id}`,
        },
      });

      if (!existing) {
        await prisma.notification.create({
          data: {
            userId: recUser.id,
            type: 'DEADLINE_APPROACHING',
            title: 'Urgent: Pickup Deadline Approaching',
            body: `Safe collection deadline for "${req.listing.title}" expires in ~${minutesLeft} minutes. Food must be collected before deadline.`,
            linkPath: `/requests/${req.id}`,
          },
        });
        remindersSent++;
      }
    }
  }

  logger.info(`[Job:deadlineReminders] Dispatched ${remindersSent} reminder notification(s).`);
  return { remindersSent };
};
