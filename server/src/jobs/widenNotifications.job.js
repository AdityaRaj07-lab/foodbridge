import prisma from '../db/prisma.js';
import logger from '../utils/logger.js';
import { calculateHaversineDistanceKm } from '../utils/geo.js';
import matchingConfig from '../config/matchingConfig.js';

/**
 * Idempotent job: extends notification tier from 3 km to full service radius (up to 10 km)
 * after 15 minutes if surplus remains unallocated.
 * Section 8.6 Tiered notifications (Grounded in Shi et al. 2020 [R1]).
 */
export const runWidenNotifications = async (now = new Date()) => {
  logger.info('[Job:widenNotifications] Starting tier widening check...');

  const delayMs = (matchingConfig.widenDelayMinutes || 15) * 60 * 1000;
  const cutoffTime = new Date(now.getTime() - delayMs);

  // Find AVAILABLE listings created > 15 minutes ago with deadline in future
  const eligibleListings = await prisma.foodListing.findMany({
    where: {
      status: 'AVAILABLE',
      createdAt: { lte: cutoffTime },
      pickupDeadline: { gt: now },
    },
    include: {
      category: true,
      requests: {
        where: {
          status: { in: ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'] },
        },
      },
    },
  });

  if (eligibleListings.length === 0) {
    logger.info('[Job:widenNotifications] No eligible listings for tier widening.');
    return { notificationsSent: 0 };
  }

  // Fetch verified recipients
  const verifiedRecipients = await prisma.organisation.findMany({
    where: {
      recipientProfile: { isNot: null },
      verificationStatus: 'VERIFIED',
    },
    include: {
      recipientProfile: true,
      users: { where: { isActive: true } },
    },
  });

  let notificationsSent = 0;

  for (const listing of eligibleListings) {
    const totalQty = Number(listing.quantityTotal);
    const heldQty = listing.requests.reduce((sum, r) => sum + Number(r.quantity), 0);
    const unallocated = totalQty - heldQty;

    if (unallocated <= 0) continue;

    for (const recipient of verifiedRecipients) {
      if (recipient.id === listing.donorOrgId) continue;

      const distanceKm = calculateHaversineDistanceKm(
        listing.latitude,
        listing.longitude,
        recipient.latitude,
        recipient.longitude
      );

      const maxDist = Math.min(
        matchingConfig.maxDistanceKm || 10,
        recipient.recipientProfile?.serviceRadiusKm || 10
      );

      // Widening applies to recipients beyond initial tier (3 km) up to maxDist (10 km)
      if (distanceKm > 3 && distanceKm <= maxDist) {
        // Check if recipient users were already notified for this listing
        for (const user of recipient.users) {
          const existingNotif = await prisma.notification.findFirst({
            where: {
              userId: user.id,
              linkPath: `/listings/${listing.id}`,
            },
          });

          if (!existingNotif) {
            await prisma.notification.create({
              data: {
                userId: user.id,
                type: 'SURPLUS_WIDENED',
                title: 'Surplus Available in Your Area',
                body: `${unallocated} ${listing.unit} of "${listing.title}" is still available ~${distanceKm.toFixed(1)} km away. Claim before safe collection deadline!`,
                linkPath: `/listings/${listing.id}`,
              },
            });
            notificationsSent++;
          }
        }
      }
    }
  }

  logger.info(`[Job:widenNotifications] Dispatched ${notificationsSent} widened notification(s).`);
  return { notificationsSent };
};
