import prisma from '../../db/prisma.js';
import matchingConfig from '../../config/matchingConfig.js';
import {
  NotFoundError,
  ForbiddenError,
  ValidationError,
  ConflictError,
  IllegalTransitionError,
  QuantityExceededError,
  CapacityExceededError,
} from '../../utils/errors.js';
import { getRecipientRemainingCapacity, getListingAllocations } from '../matching/matching.service.js';
import { serializeRequest, serializeRequests } from '../../utils/serializers.js';

export const ALLOWED_TRANSITIONS = {
  REQUESTED: ['ACCEPTED', 'DECLINED', 'CANCELLED', 'EXPIRED', 'FAILED'],
  ACCEPTED: ['PICKUP_SCHEDULED', 'CANCELLED', 'FAILED'],
  PICKUP_SCHEDULED: ['PICKUP_SCHEDULED', 'COLLECTED', 'CANCELLED', 'FAILED'],
  COLLECTED: ['DELIVERED', 'FAILED'],
  DELIVERED: [],
  DECLINED: [],
  CANCELLED: [],
  EXPIRED: [],
  FAILED: [],
};

/**
 * Creates a donation request initiated by a verified Recipient.
 */
export const createRecipientRequest = async (listingId, recipientUser, data) => {
  const { quantity, recipientAckInspection, note } = data;
  const numQty = Number(quantity);

  if (!recipientAckInspection) {
    throw new ValidationError('Recipient must acknowledge food safety inspection obligation');
  }

  const now = new Date();

  return await prisma.$transaction(async (tx) => {
    // 1. Lock listing row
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

    if (listing.status !== 'AVAILABLE') {
      throw new ConflictError(`Cannot request listing with status ${listing.status}`);
    }

    if (new Date(listing.pickupDeadline) <= now) {
      throw new ValidationError('Pickup deadline has already passed');
    }

    if (listing.donorOrgId === recipientUser.organisationId) {
      throw new ValidationError('Cannot request surplus from your own organisation');
    }

    // Check existing active request for this recipient org
    const existing = listing.requests.find((r) => r.recipientOrgId === recipientUser.organisationId);
    if (existing) {
      throw new ConflictError('Your organisation already has an active request on this listing');
    }

    // 2. Check unallocated quantity
    const totalQty = Number(listing.quantityTotal);
    const existingHeld = listing.requests.reduce((sum, r) => sum + Number(r.quantity), 0);
    const stillUnallocated = Math.max(0, totalQty - existingHeld);

    if (numQty > stillUnallocated) {
      throw new QuantityExceededError(
        `Requested quantity (${numQty}) exceeds available unallocated quantity (${stillUnallocated} ${listing.unit})`
      );
    }

    // 3. Check recipient daily capacity for this unit
    const { remainingCapacity } = await getRecipientRemainingCapacity(
      recipientUser.organisationId,
      listing.unit,
      tx,
      now
    );

    if (numQty > remainingCapacity) {
      throw new CapacityExceededError(
        `Requested quantity (${numQty}) exceeds your remaining daily capacity (${remainingCapacity} ${listing.unit})`
      );
    }

    // 4. Create request
    const holdExpiresAt = new Date(now.getTime() + matchingConfig.holdMinutes * 60 * 1000);
    const request = await tx.donationRequest.create({
      data: {
        listingId: listing.id,
        recipientOrgId: recipientUser.organisationId,
        initiatedBy: 'RECIPIENT',
        quantity: numQty,
        status: 'REQUESTED',
        holdExpiresAt,
        recipientAckInspection: true,
        note,
      },
    });

    // 5. Create StatusHistory
    await tx.statusHistory.create({
      data: {
        requestId: request.id,
        fromStatus: null,
        toStatus: 'REQUESTED',
        actorId: recipientUser.id,
        reason: note || 'Recipient initiated surplus request',
      },
    });

    // 6. Update listing status if fully allocated
    if (existingHeld + numQty >= totalQty) {
      await tx.foodListing.update({
        where: { id: listing.id },
        data: { status: 'FULLY_ALLOCATED' },
      });
    }

    // 7. Notify donor organisation users
    const donorUsers = await tx.user.findMany({
      where: { organisationId: listing.donorOrgId, isActive: true },
    });

    for (const dUser of donorUsers) {
      await tx.notification.create({
        data: {
          userId: dUser.id,
          type: 'REQUEST_RECEIVED',
          title: 'New Surplus Request Received',
          body: `A verified recipient requested ${numQty} ${listing.unit} for "${listing.title}". Please review and accept.`,
          linkPath: `/requests/${request.id}`,
        },
      });
    }

    return serializeRequest(request, recipientUser);
  });
};

/**
 * Central state machine transition function.
 */
export const transitionRequestStatus = async ({
  requestId,
  toStatus,
  actorUser,
  reason = null,
  additionalData = {},
  tx = null,
}) => {
  const runner = async (db) => {
    // Fetch request with related listing
    const request = await db.donationRequest.findUnique({
      where: { id: requestId },
      include: {
        listing: {
          include: {
            requests: true,
          },
        },
        recipientOrg: {
          include: { users: { where: { isActive: true } } },
        },
      },
    });

    if (!request) {
      throw new NotFoundError('Donation request not found');
    }

    const isDonorParty = actorUser.organisationId === request.listing.donorOrgId;
    const isRecipientParty = actorUser.organisationId === request.recipientOrgId;
    const isAdmin = actorUser.role === 'ADMIN';

    if (!isDonorParty && !isRecipientParty && !isAdmin) {
      throw new ForbiddenError('You are not authorized to modify this donation request');
    }

    const fromStatus = request.status;

    // Check transition validity
    const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(toStatus)) {
      throw new IllegalTransitionError(
        `Illegal status transition from ${fromStatus} to ${toStatus}`
      );
    }

    // Enforce role-specific transition rules
    if (toStatus === 'ACCEPTED') {
      if (request.initiatedBy === 'RECIPIENT' && !isDonorParty && !isAdmin) {
        throw new ForbiddenError('Only the donor organisation can accept a recipient-initiated request');
      }
      if (request.initiatedBy === 'DONOR') {
        if (!isRecipientParty && !isAdmin) {
          throw new ForbiddenError('Only the recipient organisation can accept a donor offer');
        }
        if (!additionalData.recipientAckInspection && !request.recipientAckInspection) {
          throw new ValidationError('Recipient must acknowledge food safety inspection obligation');
        }
      }
    }

    if (toStatus === 'DECLINED') {
      if (request.initiatedBy === 'RECIPIENT' && !isDonorParty && !isAdmin) {
        throw new ForbiddenError('Only the donor organisation can decline this request');
      }
      if (request.initiatedBy === 'DONOR' && !isRecipientParty && !isAdmin) {
        throw new ForbiddenError('Only the recipient organisation can decline this offer');
      }
    }

    if (toStatus === 'COLLECTED') {
      if (!isDonorParty && !isAdmin) {
        throw new ForbiddenError('Only the donor organisation can confirm surplus handover');
      }
    }

    if (toStatus === 'DELIVERED') {
      if (!isRecipientParty && !isAdmin) {
        throw new ForbiddenError('Only the recipient organisation can confirm safe delivery');
      }
    }

    if (toStatus === 'FAILED' && !reason) {
      throw new ValidationError('A reason is mandatory when reporting a donation failure');
    }

    // Prepare update payload
    const updatePayload = {
      status: toStatus,
      updatedAt: new Date(),
    };

    if (toStatus === 'ACCEPTED') {
      updatePayload.holdExpiresAt = null; // Hold no longer expires
      if (additionalData.recipientAckInspection) {
        updatePayload.recipientAckInspection = true;
      }
    }

    if (toStatus === 'FAILED') {
      updatePayload.failureReason = reason;
      updatePayload.holdExpiresAt = null;
    }

    if (['DECLINED', 'CANCELLED', 'EXPIRED'].includes(toStatus)) {
      updatePayload.holdExpiresAt = null;
    }

    // Update request
    const updatedRequest = await db.donationRequest.update({
      where: { id: requestId },
      data: updatePayload,
      include: {
        listing: { include: { donorOrg: true } },
        recipientOrg: true,
        pickup: true,
        collection: true,
      },
    });

    // Create StatusHistory entry
    await db.statusHistory.create({
      data: {
        requestId,
        fromStatus,
        toStatus,
        actorId: actorUser.id,
        reason,
      },
    });

    // Listing status synchronization
    const listingId = request.listingId;
    const allListingRequests = await db.donationRequest.findMany({
      where: { listingId },
    });

    const activeStatuses = ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'];
    const activeRequests = allListingRequests.filter((r) => activeStatuses.includes(r.status));
    const totalHeld = activeRequests.reduce((sum, r) => sum + Number(r.quantity), 0);
    const totalSurplus = Number(request.listing.quantityTotal);

    if (toStatus === 'DELIVERED') {
      // Check if all requests on listing are terminal
      const terminalStatuses = ['DELIVERED', 'FAILED', 'CANCELLED', 'DECLINED', 'EXPIRED'];
      const allTerminal = allListingRequests.every((r) => terminalStatuses.includes(r.status));
      if (allTerminal && allListingRequests.some((r) => r.status === 'DELIVERED')) {
        await db.foodListing.update({
          where: { id: listingId },
          data: { status: 'COMPLETED' },
        });
      }
    } else if (['DECLINED', 'CANCELLED', 'EXPIRED', 'FAILED'].includes(toStatus)) {
      // Released quantity: if listing was FULLY_ALLOCATED and now has room before deadline
      if (
        request.listing.status === 'FULLY_ALLOCATED' &&
        totalHeld < totalSurplus &&
        new Date(request.listing.pickupDeadline) > new Date()
      ) {
        await db.foodListing.update({
          where: { id: listingId },
          data: { status: 'AVAILABLE' },
        });
      }
    } else if (['REQUESTED', 'ACCEPTED'].includes(toStatus)) {
      if (totalHeld >= totalSurplus && request.listing.status === 'AVAILABLE') {
        await db.foodListing.update({
          where: { id: listingId },
          data: { status: 'FULLY_ALLOCATED' },
        });
      }
    }

    // Send notification to counterpart
    const notifyTargetUsers = isDonorParty
      ? request.recipientOrg?.users || []
      : await db.user.findMany({
          where: { organisationId: request.listing.donorOrgId, isActive: true },
        });

    for (const targetUser of notifyTargetUsers) {
      await db.notification.create({
        data: {
          userId: targetUser.id,
          type: `REQUEST_${toStatus}`,
          title: `Request Status: ${toStatus}`,
          body: `Donation request for "${request.listing.title}" is now ${toStatus}.${reason ? ` Reason: ${reason}` : ''}`,
          linkPath: `/requests/${request.id}`,
        },
      });
    }

    return updatedRequest;
  };

  if (tx) {
    return await runner(tx);
  }
  return await prisma.$transaction(runner);
};

/**
 * Fetches single request with full history and applies privacy serializer.
 */
export const getRequestById = async (requestId, viewingUser) => {
  const request = await prisma.donationRequest.findUnique({
    where: { id: requestId },
    include: {
      listing: {
        include: {
          donorOrg: true,
          category: true,
          requests: true,
        },
      },
      recipientOrg: true,
      pickup: true,
      collection: true,
      history: {
        orderBy: { createdAt: 'asc' },
      },
      feedback: true,
    },
  });

  if (!request) {
    throw new NotFoundError('Donation request not found');
  }

  const isDonorParty = viewingUser.organisationId === request.listing.donorOrgId;
  const isRecipientParty = viewingUser.organisationId === request.recipientOrgId;
  const isAdmin = viewingUser.role === 'ADMIN';

  if (!isDonorParty && !isRecipientParty && !isAdmin) {
    throw new NotFoundError('Donation request not found');
  }

  return serializeRequest(request, viewingUser);
};

/**
 * Lists requests for viewing organisation with optional status filter.
 */
export const listRequests = async (viewingUser, query = {}) => {
  const { status } = query;
  const where = {};

  if (status) {
    where.status = status;
  }

  if (viewingUser.role === 'DONOR') {
    where.listing = { donorOrgId: viewingUser.organisationId };
  } else if (viewingUser.role === 'RECIPIENT') {
    where.recipientOrgId = viewingUser.organisationId;
  } else if (viewingUser.role !== 'ADMIN') {
    throw new ForbiddenError('Unauthorized to view requests');
  }

  const requests = await prisma.donationRequest.findMany({
    where,
    include: {
      listing: {
        include: {
          donorOrg: true,
          category: true,
        },
      },
      recipientOrg: true,
      pickup: true,
      collection: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return serializeRequests(requests, viewingUser);
};

/**
 * Schedules pickup window and collector details.
 */
export const schedulePickup = async (requestId, actorUser, data) => {
  const { windowStart, windowEnd, collectorType, collectorName, collectorPhone, notes } = data;

  return await prisma.$transaction(async (tx) => {
    const request = await tx.donationRequest.findUnique({
      where: { id: requestId },
      include: { listing: true },
    });

    if (!request) {
      throw new NotFoundError('Donation request not found');
    }

    const isDonorParty = actorUser.organisationId === request.listing.donorOrgId;
    const isRecipientParty = actorUser.organisationId === request.recipientOrgId;
    const isAdmin = actorUser.role === 'ADMIN';

    if (!isDonorParty && !isRecipientParty && !isAdmin) {
      throw new ForbiddenError('You are not authorized to schedule pickup for this request');
    }

    if (!['ACCEPTED', 'PICKUP_SCHEDULED'].includes(request.status)) {
      throw new IllegalTransitionError(
        `Cannot schedule pickup for request in status ${request.status}. Must be ACCEPTED or PICKUP_SCHEDULED.`
      );
    }

    // Must fit before pickup deadline
    if (new Date(windowEnd) > new Date(request.listing.pickupDeadline)) {
      throw new ValidationError(
        'Pickup window end time must be before or equal to the safe collection deadline'
      );
    }

    // Upsert PickupSchedule
    const pickup = await tx.pickupSchedule.upsert({
      where: { requestId },
      update: {
        windowStart: new Date(windowStart),
        windowEnd: new Date(windowEnd),
        collectorType,
        collectorName,
        collectorPhone,
        notes,
      },
      create: {
        requestId,
        windowStart: new Date(windowStart),
        windowEnd: new Date(windowEnd),
        collectorType,
        collectorName,
        collectorPhone,
        notes,
      },
    });

    // Transition to PICKUP_SCHEDULED if currently ACCEPTED
    if (request.status === 'ACCEPTED') {
      await transitionRequestStatus({
        requestId,
        toStatus: 'PICKUP_SCHEDULED',
        actorUser,
        reason: `Pickup scheduled for ${windowStart}`,
        tx,
      });
    }

    return pickup;
  });
};

/**
 * Donor confirms surplus handover left premises.
 */
export const confirmCollected = async (requestId, actorUser, data = {}) => {
  const { notes } = data;

  return await prisma.$transaction(async (tx) => {
    // 1. Transition state
    await transitionRequestStatus({
      requestId,
      toStatus: 'COLLECTED',
      actorUser,
      reason: notes || 'Donor confirmed collection at handover',
      tx,
    });

    // 2. Upsert collection record
    const collection = await tx.collectionRecord.upsert({
      where: { requestId },
      update: {
        collectedAt: new Date(),
        donorConfirmedById: actorUser.id,
        outcomeNote: notes,
      },
      create: {
        requestId,
        collectedAt: new Date(),
        donorConfirmedById: actorUser.id,
        outcomeNote: notes,
      },
    });

    return collection;
  });
};

/**
 * Recipient confirms safe delivery and inspected quantity.
 */
export const confirmDelivered = async (requestId, actorUser, data) => {
  const { quantityReceived, note } = data;

  return await prisma.$transaction(async (tx) => {
    // 1. Transition state
    await transitionRequestStatus({
      requestId,
      toStatus: 'DELIVERED',
      actorUser,
      reason: note || `Recipient verified delivery: ${quantityReceived} received`,
      tx,
    });

    // 2. Upsert collection record
    const collection = await tx.collectionRecord.upsert({
      where: { requestId },
      update: {
        deliveredAt: new Date(),
        recipientConfirmedById: actorUser.id,
        quantityReceived,
        outcomeNote: note,
      },
      create: {
        requestId,
        deliveredAt: new Date(),
        recipientConfirmedById: actorUser.id,
        quantityReceived,
        outcomeNote: note,
      },
    });

    return collection;
  });
};

/**
 * Creates post-handover feedback.
 */
export const createFeedback = async (requestId, actorUser, data) => {
  const { rating, comment } = data;

  const request = await prisma.donationRequest.findUnique({
    where: { id: requestId },
    include: { listing: true },
  });

  if (!request) {
    throw new NotFoundError('Donation request not found');
  }

  const isDonor = actorUser.organisationId === request.listing.donorOrgId;
  const isRecipient = actorUser.organisationId === request.recipientOrgId;

  if (!isDonor && !isRecipient && actorUser.role !== 'ADMIN') {
    throw new ForbiddenError('Only donation participants may submit feedback');
  }

  if (!['DELIVERED', 'FAILED'].includes(request.status)) {
    throw new ConflictError('Feedback can only be submitted after request is DELIVERED or FAILED');
  }

  // Check if feedback already submitted by this author
  const existing = await prisma.feedback.findUnique({
    where: {
      requestId_authorId: {
        requestId,
        authorId: actorUser.id,
      },
    },
  });

  if (existing) {
    throw new ConflictError('You have already submitted feedback for this request');
  }

  return await prisma.feedback.create({
    data: {
      requestId,
      authorId: actorUser.id,
      rating,
      comment,
    },
  });
};
