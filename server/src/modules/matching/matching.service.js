import prisma from '../../db/prisma.js';
import matchingConfig from '../../config/matchingConfig.js';
import {
  NotFoundError,
  ForbiddenError,
  ValidationError,
  ConflictError,
  QuantityExceededError,
  CapacityExceededError,
} from '../../utils/errors.js';
import { getKolkataDayBounds } from '../../utils/date.js';
import { computeMatches } from './matchingPure.js';

/**
 * Calculates remaining capacity for a recipient in a given unit for the current Asia/Kolkata day.
 */
export const getRecipientRemainingCapacity = async (
  recipientOrgId,
  unit,
  tx = prisma,
  date = new Date()
) => {
  const { startOfDay, endOfDay } = getKolkataDayBounds(date);

  const capRecord = await tx.recipientCapacity.findUnique({
    where: {
      recipientId_unit: {
        recipientId: recipientOrgId,
        unit,
      },
    },
  });

  if (!capRecord) {
    return { maxPerDay: 0, committedToday: 0, remainingCapacity: 0 };
  }

  const maxPerDay = Number(capRecord.maxPerDay);

  const committedAgg = await tx.donationRequest.aggregate({
    where: {
      recipientOrgId,
      listing: { unit },
      status: {
        in: ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'],
      },
      createdAt: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
    _sum: { quantity: true },
  });

  const committedToday = Number(committedAgg._sum.quantity || 0);
  const remainingCapacity = Math.max(0, maxPerDay - committedToday);

  return { maxPerDay, committedToday, remainingCapacity };
};

/**
 * Retrieves listing allocation status (total, held, still unallocated).
 */
export const getListingAllocations = async (listingId, tx = prisma) => {
  const listing = await tx.foodListing.findUnique({
    where: { id: listingId },
    include: {
      category: true,
      donorOrg: true,
      requests: {
        where: {
          status: {
            in: ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'],
          },
        },
      },
    },
  });

  if (!listing) {
    throw new NotFoundError('Food listing not found');
  }

  const totalQuantity = Number(listing.quantityTotal);
  const heldQuantity = listing.requests.reduce((sum, req) => sum + Number(req.quantity), 0);
  const unallocatedQuantity = Math.max(0, totalQuantity - heldQuantity);

  return {
    listing,
    totalQuantity,
    heldQuantity,
    unallocatedQuantity,
    activeRequests: listing.requests,
  };
};

/**
 * Computes and stores matching suggestions for a food listing.
 */
export const computeAndStoreMatches = async (listingId, viewingUser, now = new Date()) => {
  const { listing, unallocatedQuantity, activeRequests } = await getListingAllocations(listingId);

  // Authorization: must be donor owner or admin
  const isDonorOwner = listing.donorOrgId === viewingUser.organisationId;
  const isAdmin = viewingUser.role === 'ADMIN';

  if (!isDonorOwner && !isAdmin) {
    throw new ForbiddenError('Only the listing donor or an administrator may view matching suggestions');
  }

  // Fetch all verified recipient organisations
  const recipientOrgs = await prisma.organisation.findMany({
    where: {
      recipientProfile: { isNot: null },
      verificationStatus: 'VERIFIED',
      id: { not: listing.donorOrgId },
    },
    include: {
      recipientProfile: {
        include: {
          capacities: true,
          categories: true,
        },
      },
      users: {
        where: { isActive: true },
      },
    },
  });

  // Calculate remaining capacity and active request status for each candidate
  const candidates = [];
  for (const org of recipientOrgs) {
    const hasActiveRequest = activeRequests.some((r) => r.recipientOrgId === org.id);
    const { remainingCapacity } = await getRecipientRemainingCapacity(org.id, listing.unit, prisma, now);

    candidates.push({
      organisation: org,
      remainingCapacity,
      hasActiveRequest,
    });
  }

  // Run pure matching engine
  const result = computeMatches({
    listing,
    recipients: candidates,
    unallocatedQuantity,
    now,
    config: matchingConfig,
  });

  // Store matches in database (delete existing match cache for this listing to keep fresh)
  await prisma.match.deleteMany({
    where: { listingId: listing.id },
  });

  if (result.matches.length > 0) {
    await prisma.match.createMany({
      data: result.matches.map((m) => ({
        listingId: listing.id,
        recipientOrgId: m.recipientOrgId,
        rank: m.rank,
        score: m.score,
        distanceKm: m.distanceKm,
        travelMinutes: m.travelMinutes,
        suggestedQty: m.suggestedQty,
        components: m.components || {},
        eligible: m.eligible,
        exclusionReason: m.exclusionReason,
        computedAt: now,
      })),
    });
  }

  return {
    listingId: listing.id,
    computedAt: now.toISOString(),
    unallocatedQuantity: result.unallocatedQuantity,
    totalAllocated: result.totalAllocated,
    plan: result.plan,
    matches: result.matches,
  };
};

/**
 * Retrieves the latest stored matches for a listing.
 */
export const getLatestMatches = async (listingId, viewingUser) => {
  const listing = await prisma.foodListing.findUnique({
    where: { id: listingId },
    select: { id: true, donorOrgId: true },
  });

  if (!listing) {
    throw new NotFoundError('Food listing not found');
  }

  const isDonorOwner = listing.donorOrgId === viewingUser.organisationId;
  const isAdmin = viewingUser.role === 'ADMIN';

  if (!isDonorOwner && !isAdmin) {
    throw new ForbiddenError('Only the listing donor or an administrator may view matching suggestions');
  }

  const storedMatches = await prisma.match.findMany({
    where: { listingId },
    orderBy: [
      { eligible: 'desc' },
      { rank: 'asc' },
    ],
  });

  if (storedMatches.length === 0) {
    // If none stored yet, compute freshly
    return computeAndStoreMatches(listingId, viewingUser);
  }

  // Enrich with recipient names and areas
  const orgIds = storedMatches.map((m) => m.recipientOrgId);
  const orgs = await prisma.organisation.findMany({
    where: { id: { in: orgIds } },
    select: { id: true, name: true, area: true },
  });
  const orgMap = new Map(orgs.map((o) => [o.id, o]));

  const formattedMatches = storedMatches.map((m) => {
    const org = orgMap.get(m.recipientOrgId);
    return {
      recipientOrgId: m.recipientOrgId,
      name: org?.name || 'Unknown',
      area: org?.area || 'Unknown',
      rank: m.rank,
      score: m.score,
      distanceKm: m.distanceKm,
      travelMinutes: m.travelMinutes,
      suggestedQty: Number(m.suggestedQty),
      eligible: m.eligible,
      exclusionReason: m.exclusionReason,
      components: m.components,
    };
  });

  const plan = formattedMatches
    .filter((m) => m.eligible && m.suggestedQty > 0)
    .map((m) => ({
      recipientOrgId: m.recipientOrgId,
      name: m.name,
      suggestedQty: m.suggestedQty,
    }));

  const totalAllocated = plan.reduce((sum, p) => sum + p.suggestedQty, 0);

  return {
    listingId,
    computedAt: storedMatches[0].computedAt.toISOString(),
    plan,
    totalAllocated,
    matches: formattedMatches,
  };
};

/**
 * Offers allocations to selected recipients in a single atomic transaction.
 * Follows section 14 concurrency controls:
 * 1. Lock listing row with SELECT ... FOR UPDATE.
 * 2. Recompute held quantities and check listing capacity.
 * 3. Lock/verify recipient remaining capacity in Asia/Kolkata day.
 * 4. Create DonationRequest with initiatedBy = 'DONOR' and holdExpiresAt = now + 30m.
 * 5. Create StatusHistory entry.
 * 6. Send in-app notifications.
 */
export const createOffers = async (listingId, donorUser, offers) => {
  if (!offers || !Array.isArray(offers) || offers.length === 0) {
    throw new ValidationError('At least one recipient offer must be provided');
  }

  const now = new Date();

  return await prisma.$transaction(async (tx) => {
    // 1. Lock the listing row with FOR UPDATE
    await tx.$queryRaw`
      SELECT id FROM "FoodListing" WHERE id = ${listingId} FOR UPDATE
    `;

    const listing = await tx.foodListing.findUnique({
      where: { id: listingId },
      include: {
        category: true,
        requests: {
          where: {
            status: {
              in: ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'],
            },
          },
        },
      },
    });

    if (!listing) {
      throw new NotFoundError('Food listing not found');
    }

    if (listing.donorOrgId !== donorUser.organisationId) {
      throw new ForbiddenError('Only the donor organisation owner can create offers for this listing');
    }

    if (listing.status !== 'AVAILABLE') {
      throw new ConflictError(
        `Cannot create offers for listing with status ${listing.status}. Listing must be AVAILABLE.`
      );
    }

    if (new Date(listing.pickupDeadline) <= now) {
      throw new ValidationError('Pickup deadline has already passed');
    }

    // 2. Recompute held quantity
    const totalQuantity = Number(listing.quantityTotal);
    const existingHeld = listing.requests.reduce((sum, r) => sum + Number(r.quantity), 0);
    const stillUnallocated = Math.max(0, totalQuantity - existingHeld);

    const totalNewOfferQty = offers.reduce((sum, o) => {
      const q = Number(o.quantity);
      if (isNaN(q) || q <= 0) {
        throw new ValidationError('Offered quantity must be a positive number');
      }
      return sum + q;
    }, 0);

    if (totalNewOfferQty > stillUnallocated) {
      throw new QuantityExceededError(
        `Total offered quantity (${totalNewOfferQty}) exceeds remaining unallocated quantity (${stillUnallocated})`
      );
    }

    const createdRequests = [];
    const holdExpiresAt = new Date(now.getTime() + matchingConfig.holdMinutes * 60 * 1000);

    // 3. Process each offer
    for (const offer of offers) {
      const { recipientOrgId, quantity } = offer;
      const numQty = Number(quantity);

      if (recipientOrgId === listing.donorOrgId) {
        throw new ValidationError('Cannot make an offer to the donor organisation');
      }

      // Check recipient organisation exists and is verified
      const recipientOrg = await tx.organisation.findUnique({
        where: { id: recipientOrgId },
        include: {
          recipientProfile: {
            include: { capacities: true },
          },
          users: {
            where: { isActive: true },
          },
        },
      });

      if (!recipientOrg || !recipientOrg.recipientProfile) {
        throw new NotFoundError(`Recipient organisation ${recipientOrgId} not found`);
      }

      if (recipientOrg.verificationStatus !== 'VERIFIED') {
        throw new ValidationError(`Recipient organisation ${recipientOrg.name} is not verified`);
      }

      // Check for existing active request
      const existingRequest = listing.requests.find((r) => r.recipientOrgId === recipientOrgId);
      if (existingRequest) {
        throw new ConflictError(
          `Recipient organisation ${recipientOrg.name} already has an active request for this listing`
        );
      }

      // Check recipient daily capacity for this unit
      const { remainingCapacity } = await getRecipientRemainingCapacity(
        recipientOrgId,
        listing.unit,
        tx,
        now
      );

      if (numQty > remainingCapacity) {
        throw new CapacityExceededError(
          `Offered quantity (${numQty}) exceeds ${recipientOrg.name}'s remaining daily capacity (${remainingCapacity} ${listing.unit})`
        );
      }

      // 4. Create DonationRequest
      const newRequest = await tx.donationRequest.create({
        data: {
          listingId: listing.id,
          recipientOrgId,
          initiatedBy: 'DONOR',
          quantity: numQty,
          status: 'REQUESTED',
          holdExpiresAt,
        },
      });

      // 5. Create StatusHistory
      await tx.statusHistory.create({
        data: {
          requestId: newRequest.id,
          fromStatus: null,
          toStatus: 'REQUESTED',
          actorId: donorUser.id,
          reason: 'Donor offered allocation',
        },
      });

      // 6. Create in-app notifications for recipient coordinators
      for (const recipientUser of recipientOrg.users) {
        await tx.notification.create({
          data: {
            userId: recipientUser.id,
            type: 'DONATION_OFFER',
            title: 'New Surplus Food Offer',
            body: `You received an offer of ${numQty} ${listing.unit} for "${listing.title}". Please accept within ${matchingConfig.holdMinutes} minutes.`,
            linkPath: `/requests/${newRequest.id}`,
          },
        });
      }

      createdRequests.push({
        id: newRequest.id,
        recipientOrgId: newRequest.recipientOrgId,
        recipientName: recipientOrg.name,
        quantity: Number(newRequest.quantity),
        status: newRequest.status,
        holdExpiresAt: newRequest.holdExpiresAt,
      });
    }

    return createdRequests;
  });
};
