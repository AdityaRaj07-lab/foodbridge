import prisma from '../db/prisma.js';
import logger from '../utils/logger.js';

/**
 * Idempotent job: expires listings whose pickupDeadline has passed, and expires any non-collected requests on them.
 * Section 6.2 & 6.3: Non-collected requests on expired listings become EXPIRED with StatusHistory entries.
 */
export const runExpireListings = async (now = new Date()) => {
  logger.info('[Job:expireListings] Starting check for expired listings...');

  const expiredListings = await prisma.foodListing.findMany({
    where: {
      status: { in: ['AVAILABLE', 'FULLY_ALLOCATED'] },
      pickupDeadline: {
        lte: now,
      },
    },
    include: {
      requests: {
        where: {
          status: { in: ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED'] },
        },
        include: {
          recipientOrg: {
            include: { users: { where: { isActive: true } } },
          },
        },
      },
      donorOrg: {
        include: {
          users: { where: { isActive: true } },
        },
      },
    },
  });

  if (expiredListings.length === 0) {
    logger.info('[Job:expireListings] No expired listings found.');
    return { listingsExpired: 0, requestsExpired: 0 };
  }

  logger.info(`[Job:expireListings] Found ${expiredListings.length} listing(s) past pickup deadline.`);

  let listingsCount = 0;
  let requestsCount = 0;

  for (const listing of expiredListings) {
    await prisma.$transaction(async (tx) => {
      // 1. Mark listing as EXPIRED
      await tx.foodListing.update({
        where: { id: listing.id },
        data: { status: 'EXPIRED' },
      });
      listingsCount++;

      // 2. Mark any uncollected requests as EXPIRED
      for (const req of listing.requests) {
        await tx.donationRequest.update({
          where: { id: req.id },
          data: {
            status: 'EXPIRED',
            holdExpiresAt: null,
            failureReason: 'Pickup deadline passed before handover collection could occur',
          },
        });

        await tx.statusHistory.create({
          data: {
            requestId: req.id,
            fromStatus: req.status,
            toStatus: 'EXPIRED',
            actorId: null,
            reason: 'Pickup deadline passed before handover collection could occur',
          },
        });

        // Notify recipient coordinators
        for (const recipientUser of req.recipientOrg?.users || []) {
          await tx.notification.create({
            data: {
              userId: recipientUser.id,
              type: 'REQUEST_EXPIRED',
              title: 'Donation Request Expired',
              body: `Pickup deadline passed for "${listing.title}". Request is now expired.`,
              linkPath: `/requests/${req.id}`,
            },
          });
        }

        requestsCount++;
      }

      // Notify donor coordinators
      for (const donorUser of listing.donorOrg?.users || []) {
        await tx.notification.create({
          data: {
            userId: donorUser.id,
            type: 'LISTING_EXPIRED',
            title: 'Food Listing Expired',
            body: `Safe collection deadline for "${listing.title}" has passed. Any uncollected requests have been closed.`,
            linkPath: `/listings/${listing.id}`,
          },
        });
      }
    });
  }

  logger.info(
    `[Job:expireListings] Completed: ${listingsCount} listing(s) and ${requestsCount} request(s) expired.`
  );

  return { listingsExpired: listingsCount, requestsExpired: requestsCount };
};
