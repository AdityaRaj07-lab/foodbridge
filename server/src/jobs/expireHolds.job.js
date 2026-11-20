import prisma from '../db/prisma.js';
import logger from '../utils/logger.js';

/**
 * Idempotent job: releases requests in REQUESTED status whose holdExpiresAt has passed.
 * Section 6.4: Holds are released when a request expires.
 */
export const runExpireHolds = async (now = new Date()) => {
  logger.info('[Job:expireHolds] Starting check for expired holds...');

  const expiredRequests = await prisma.donationRequest.findMany({
    where: {
      status: 'REQUESTED',
      holdExpiresAt: {
        lte: now,
      },
    },
    include: {
      listing: {
        include: {
          requests: true,
        },
      },
      recipientOrg: {
        include: {
          users: { where: { isActive: true } },
        },
      },
    },
  });

  if (expiredRequests.length === 0) {
    logger.info('[Job:expireHolds] No expired holds found.');
    return { count: 0 };
  }

  logger.info(`[Job:expireHolds] Found ${expiredRequests.length} expired request(s) to process.`);

  let processedCount = 0;

  for (const req of expiredRequests) {
    await prisma.$transaction(async (tx) => {
      // 1. Update request status to EXPIRED
      await tx.donationRequest.update({
        where: { id: req.id },
        data: {
          status: 'EXPIRED',
          holdExpiresAt: null,
          failureReason: 'Hold expired after 30 minutes without counterpart acceptance',
        },
      });

      // 2. Write StatusHistory entry
      await tx.statusHistory.create({
        data: {
          requestId: req.id,
          fromStatus: 'REQUESTED',
          toStatus: 'EXPIRED',
          actorId: null, // System automated job
          reason: 'Hold expired after 30 minutes without counterpart acceptance',
        },
      });

      // 3. Sync listing status if it was FULLY_ALLOCATED and now has room
      const totalQuantity = Number(req.listing.quantityTotal);
      const activeRequests = req.listing.requests.filter(
        (r) =>
          r.id !== req.id &&
          ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'].includes(r.status)
      );
      const heldQuantity = activeRequests.reduce((sum, r) => sum + Number(r.quantity), 0);

      if (
        req.listing.status === 'FULLY_ALLOCATED' &&
        heldQuantity < totalQuantity &&
        new Date(req.listing.pickupDeadline) > now
      ) {
        await tx.foodListing.update({
          where: { id: req.listing.id },
          data: { status: 'AVAILABLE' },
        });
      }

      // 4. Send in-app notification to recipient coordinators
      for (const recipientUser of req.recipientOrg?.users || []) {
        await tx.notification.create({
          data: {
            userId: recipientUser.id,
            type: 'REQUEST_EXPIRED',
            title: 'Allocation Hold Expired',
            body: `The hold for ${req.quantity} ${req.listing.unit} on "${req.listing.title}" expired without acceptance.`,
            linkPath: `/requests/${req.id}`,
          },
        });
      }

      // 5. Notify donor users
      const donorUsers = await tx.user.findMany({
        where: { organisationId: req.listing.donorOrgId, isActive: true },
      });
      for (const donorUser of donorUsers) {
        await tx.notification.create({
          data: {
            userId: donorUser.id,
            type: 'HOLD_RELEASED',
            title: 'Surplus Hold Released',
            body: `Hold on ${req.quantity} ${req.listing.unit} for "${req.listing.title}" has expired and is now available again.`,
            linkPath: `/listings/${req.listing.id}`,
          },
        });
      }

      processedCount++;
    });
  }

  logger.info(`[Job:expireHolds] Successfully processed ${processedCount} expired hold(s).`);
  return { count: processedCount };
};
