import prisma from '../../db/prisma.js';
import { NotFoundError, ValidationError } from '../../utils/errors.js';

const VALID_UNITS = ['PORTIONS', 'KG', 'LITRES', 'PACKETS'];

/**
 * Returns distinct impact metrics for a specific organisation.
 * Section 11 & Section 14 Item 11:
 * - Always separate counts per unit (PORTIONS, KG, LITRES, PACKETS)
 * - NEVER convert between units or sum across units
 * - Exclude unsafe/failed food from delivered
 */
export const getOrganisationAnalytics = async (user, query = {}) => {
  if (!user.organisationId) {
    throw new NotFoundError('User does not belong to an organisation');
  }

  const orgId = user.organisationId;
  const isDonor = user.role === 'DONOR';

  // Initialize per-unit counters
  const byUnit = {};
  for (const unit of VALID_UNITS) {
    byUnit[unit] = {
      listed: 0,
      requested: 0,
      collected: 0,
      delivered: 0,
      failed: 0,
    };
  }

  // 1. If Donor: fetch listings created by this org
  if (isDonor) {
    const listings = await prisma.foodListing.findMany({
      where: { donorOrgId: orgId },
      select: {
        id: true,
        unit: true,
        quantityTotal: true,
        status: true,
      },
    });

    for (const l of listings) {
      const unit = l.unit;
      const qty = Number(l.quantityTotal);
      if (byUnit[unit]) {
        byUnit[unit].listed += qty;
      }
    }
  }

  // 2. Fetch requests (as donor org or recipient org)
  const requestWhere = isDonor
    ? { listing: { donorOrgId: orgId } }
    : { recipientOrgId: orgId };

  const requests = await prisma.donationRequest.findMany({
    where: requestWhere,
    include: {
      listing: { select: { unit: true, createdAt: true } },
      collection: true,
      history: { orderBy: { createdAt: 'asc' } },
    },
  });

  let totalListingToAcceptMinutes = 0;
  let countListingToAccept = 0;
  let totalAcceptToDeliverMinutes = 0;
  let countAcceptToDeliver = 0;

  for (const r of requests) {
    const unit = r.listing.unit;
    const requestedQty = Number(r.quantity);

    if (byUnit[unit]) {
      byUnit[unit].requested += requestedQty;

      // Status-based accounting
      if (['COLLECTED', 'DELIVERED'].includes(r.status)) {
        byUnit[unit].collected += requestedQty;
      }

      if (r.status === 'DELIVERED') {
        const deliveredQty = r.collection?.quantityReceived
          ? Number(r.collection.quantityReceived)
          : requestedQty;
        byUnit[unit].delivered += deliveredQty;
      }

      if (['FAILED', 'CANCELLED', 'EXPIRED'].includes(r.status)) {
        byUnit[unit].failed += requestedQty;
      }
    }

    // Operational turnaround times
    const acceptHistory = r.history.find((h) => h.toStatus === 'ACCEPTED');
    if (acceptHistory && r.listing?.createdAt) {
      const minutes = (new Date(acceptHistory.createdAt) - new Date(r.listing.createdAt)) / 60000;
      if (minutes >= 0) {
        totalListingToAcceptMinutes += minutes;
        countListingToAccept++;
      }
    }

    if (acceptHistory && r.collection?.deliveredAt) {
      const minutes = (new Date(r.collection.deliveredAt) - new Date(acceptHistory.createdAt)) / 60000;
      if (minutes >= 0) {
        totalAcceptToDeliverMinutes += minutes;
        countAcceptToDeliver++;
      }
    }
  }

  return {
    organisationId: orgId,
    role: user.role,
    byUnit,
    operational: {
      totalRequests: requests.length,
      deliveredCount: requests.filter((r) => r.status === 'DELIVERED').length,
      avgListingToAcceptanceMinutes:
        countListingToAccept > 0 ? Math.round(totalListingToAcceptMinutes / countListingToAccept) : null,
      avgAcceptanceToDeliveryMinutes:
        countAcceptToDeliver > 0 ? Math.round(totalAcceptToDeliverMinutes / countAcceptToDeliver) : null,
    },
    safetyPolicy: {
      humanConsumptionOnly: true,
      conversionsAllowed: false,
      disclaimer: 'FoodBridge strictly separates units and excludes unverified or failed food transfers.',
    },
  };
};

/**
 * Returns platform-wide aggregate impact metrics across Jaipur.
 * Section 11 & Section 14 Item 11:
 * - Aggregates partitioned strictly by unit
 * - No fictitious CO2 or tree savings formulas
 */
export const getPlatformAnalytics = async (query = {}) => {
  const byUnit = {};
  for (const unit of VALID_UNITS) {
    byUnit[unit] = {
      listed: 0,
      requested: 0,
      collected: 0,
      delivered: 0,
      failed: 0,
    };
  }

  // 1. Group listings by unit
  const listings = await prisma.foodListing.findMany({
    select: {
      unit: true,
      quantityTotal: true,
      status: true,
    },
  });

  for (const l of listings) {
    const unit = l.unit;
    if (byUnit[unit]) {
      byUnit[unit].listed += Number(l.quantityTotal);
    }
  }

  // 2. All donation requests
  const requests = await prisma.donationRequest.findMany({
    include: {
      listing: { select: { unit: true, createdAt: true } },
      collection: true,
      history: { orderBy: { createdAt: 'asc' } },
    },
  });

  let totalListingToAcceptMinutes = 0;
  let countListingToAccept = 0;
  let totalAcceptToDeliverMinutes = 0;
  let countAcceptToDeliver = 0;

  for (const r of requests) {
    const unit = r.listing.unit;
    const requestedQty = Number(r.quantity);

    if (byUnit[unit]) {
      byUnit[unit].requested += requestedQty;

      if (['COLLECTED', 'DELIVERED'].includes(r.status)) {
        byUnit[unit].collected += requestedQty;
      }

      if (r.status === 'DELIVERED') {
        const deliveredQty = r.collection?.quantityReceived
          ? Number(r.collection.quantityReceived)
          : requestedQty;
        byUnit[unit].delivered += deliveredQty;
      }

      if (['FAILED', 'CANCELLED', 'EXPIRED'].includes(r.status)) {
        byUnit[unit].failed += requestedQty;
      }
    }

    const acceptHistory = r.history.find((h) => h.toStatus === 'ACCEPTED');
    if (acceptHistory && r.listing?.createdAt) {
      const minutes = (new Date(acceptHistory.createdAt) - new Date(r.listing.createdAt)) / 60000;
      if (minutes >= 0) {
        totalListingToAcceptMinutes += minutes;
        countListingToAccept++;
      }
    }

    if (acceptHistory && r.collection?.deliveredAt) {
      const minutes = (new Date(r.collection.deliveredAt) - new Date(acceptHistory.createdAt)) / 60000;
      if (minutes >= 0) {
        totalAcceptToDeliverMinutes += minutes;
        countAcceptToDeliver++;
      }
    }
  }

  const [activeDonors, activeRecipients] = await Promise.all([
    prisma.organisation.count({
      where: { donorProfile: { isNot: null }, verificationStatus: 'VERIFIED' },
    }),
    prisma.organisation.count({
      where: { recipientProfile: { isNot: null }, verificationStatus: 'VERIFIED' },
    }),
  ]);

  return {
    city: 'Jaipur, Rajasthan',
    timezone: 'Asia/Kolkata',
    byUnit,
    operationalVelocity: {
      totalListings: listings.length,
      totalRequests: requests.length,
      deliveredTransfers: requests.filter((r) => r.status === 'DELIVERED').length,
      activeVerifiedDonors: activeDonors,
      activeVerifiedRecipients: activeRecipients,
      avgListingToAcceptanceMinutes:
        countListingToAccept > 0 ? Math.round(totalListingToAcceptMinutes / countListingToAccept) : null,
      avgAcceptanceToDeliveryMinutes:
        countAcceptToDeliver > 0 ? Math.round(totalAcceptToDeliverMinutes / countAcceptToDeliver) : null,
    },
    principles: {
      humanConsumptionOnly: true,
      isolatedUnits: true,
      disclaimer:
        'FoodBridge adheres to transparent operational accounting. Metrics are strictly partitioned by unit (Portions, Kg, Litres, Packets) and never combined.',
    },
  };
};
