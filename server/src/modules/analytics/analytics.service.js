import { Prisma } from '@prisma/client';
import prisma from '../../db/prisma.js';
import { NotFoundError } from '../../utils/errors.js';

const VALID_UNITS = ['PORTIONS', 'KG', 'LITRES', 'PACKETS'];

/**
 * Returns distinct impact metrics for a specific organisation using database aggregations.
 * Grounded in R9 (Hecht & Neff 2019) and R10 (Spang et al. 2019):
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
  const includeDemo = query.includeDemo === 'true';

  // Initialize per-unit counters
  const byUnit = {};
  for (const unit of VALID_UNITS) {
    byUnit[unit] = {
      listed: 0,
      requested: 0,
      collected: 0,
      delivered: 0,
      failed: 0,
      conversionRate: 0,
    };
  }

  // 1. Database aggregation for listings (if Donor)
  if (isDonor) {
    const listingAgg = await prisma.$queryRaw`
      SELECT 
        fl.unit::text as "unit",
        COALESCE(SUM(fl."quantityTotal"), 0)::float as "listedQty",
        COUNT(CASE WHEN fl.status = 'CANCELLED' THEN 1 END)::int as "cancelledCount",
        COUNT(CASE WHEN fl.status = 'EXPIRED' THEN 1 END)::int as "expiredCount"
      FROM "FoodListing" fl
      WHERE fl."donorOrgId" = ${orgId}
        AND fl.status != 'DRAFT'
        ${includeDemo ? Prisma.empty : Prisma.sql`AND fl."isDemo" = false`}
      GROUP BY fl.unit
    `;

    for (const row of listingAgg) {
      if (byUnit[row.unit]) {
        byUnit[row.unit].listed = Number(row.listedQty) || 0;
      }
    }
  }

  // 2. Database aggregation for requests
  const requestAgg = await prisma.$queryRaw`
    SELECT 
      fl.unit::text as "unit",
      COUNT(dr.id)::int as "totalRequests",
      COALESCE(SUM(dr.quantity), 0)::float as "requestedQty",
      COALESCE(SUM(CASE WHEN dr.status IN ('COLLECTED', 'DELIVERED') THEN dr.quantity ELSE 0 END), 0)::float as "collectedQty",
      COALESCE(SUM(CASE WHEN dr.status = 'DELIVERED' THEN COALESCE(cr."quantityReceived", dr.quantity) ELSE 0 END), 0)::float as "deliveredQty",
      COALESCE(SUM(CASE WHEN dr.status IN ('FAILED', 'CANCELLED', 'EXPIRED') THEN dr.quantity ELSE 0 END), 0)::float as "failedQty"
    FROM "DonationRequest" dr
    JOIN "FoodListing" fl ON dr."listingId" = fl.id
    LEFT JOIN "CollectionRecord" cr ON cr."requestId" = dr.id
    WHERE ${isDonor ? Prisma.sql`fl."donorOrgId" = ${orgId}` : Prisma.sql`dr."recipientOrgId" = ${orgId}`}
      ${includeDemo ? Prisma.empty : Prisma.sql`AND fl."isDemo" = false`}
    GROUP BY fl.unit
  `;

  for (const row of requestAgg) {
    if (byUnit[row.unit]) {
      byUnit[row.unit].requested = Number(row.requestedQty) || 0;
      byUnit[row.unit].collected = Number(row.collectedQty) || 0;
      byUnit[row.unit].delivered = Number(row.deliveredQty) || 0;
      byUnit[row.unit].failed = Number(row.failedQty) || 0;
      byUnit[row.unit].conversionRate =
        byUnit[row.unit].listed > 0
          ? Math.round((byUnit[row.unit].delivered / byUnit[row.unit].listed) * 100) / 100
          : 0;
    }
  }

  // 3. Operational turnaround times via database aggregation
  const velocityAgg = await prisma.$queryRaw`
    SELECT 
      AVG(EXTRACT(EPOCH FROM (sh."createdAt" - fl."createdAt")) / 60)::float as "avgListingToAccept",
      AVG(EXTRACT(EPOCH FROM (cr."deliveredAt" - sh."createdAt")) / 60)::float as "avgAcceptToDeliver",
      COUNT(CASE WHEN dr.status = 'DELIVERED' THEN 1 END)::int as "deliveredRequests",
      COUNT(CASE WHEN dr.status IN ('ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED') THEN 1 END)::int as "acceptedRequests",
      COUNT(CASE WHEN dr.status = 'FAILED' THEN 1 END)::int as "failedRequests",
      COUNT(CASE WHEN dr.status = 'CANCELLED' THEN 1 END)::int as "cancelledRequests",
      COUNT(CASE WHEN dr.status = 'EXPIRED' THEN 1 END)::int as "expiredRequests"
    FROM "DonationRequest" dr
    JOIN "FoodListing" fl ON dr."listingId" = fl.id
    LEFT JOIN "CollectionRecord" cr ON cr."requestId" = dr.id
    LEFT JOIN "StatusHistory" sh ON sh."requestId" = dr.id AND sh."toStatus" = 'ACCEPTED'
    WHERE ${isDonor ? Prisma.sql`fl."donorOrgId" = ${orgId}` : Prisma.sql`dr."recipientOrgId" = ${orgId}`}
      ${includeDemo ? Prisma.empty : Prisma.sql`AND fl."isDemo" = false`}
  `;

  const vel = velocityAgg[0] || {};
  const acceptedRequests = Number(vel.acceptedRequests) || 0;
  const deliveredRequests = Number(vel.deliveredRequests) || 0;
  const completionRate =
    acceptedRequests > 0 ? Math.round((deliveredRequests / acceptedRequests) * 100) / 100 : 0;

  return {
    organisationId: orgId,
    role: user.role,
    byUnit,
    operational: {
      totalRequests: (Number(vel.acceptedRequests) || 0) + (Number(vel.failedRequests) || 0) + (Number(vel.cancelledRequests) || 0),
      deliveredCount: deliveredRequests,
      acceptedCount: acceptedRequests,
      completionRate,
      avgListingToAcceptanceMinutes:
        vel.avgListingToAccept != null ? Math.round(Number(vel.avgListingToAccept)) : null,
      avgAcceptanceToDeliveryMinutes:
        vel.avgAcceptToDeliver != null ? Math.round(Number(vel.avgAcceptToDeliver)) : null,
      counts: {
        failed: Number(vel.failedRequests) || 0,
        cancelled: Number(vel.cancelledRequests) || 0,
        expired: Number(vel.expiredRequests) || 0,
      },
    },
    safetyPolicy: {
      humanConsumptionOnly: true,
      conversionsAllowed: false,
      disclaimer: 'Measured values only; no estimates. Units are strictly isolated.',
    },
  };
};

/**
 * Returns platform-wide aggregate impact metrics across Jaipur using database aggregations.
 */
export const getPlatformAnalytics = async (query = {}) => {
  const includeDemo = query.includeDemo === 'true';

  const byUnit = {};
  for (const unit of VALID_UNITS) {
    byUnit[unit] = {
      listed: 0,
      requested: 0,
      collected: 0,
      delivered: 0,
      failed: 0,
      conversionRate: 0,
    };
  }

  // 1. Group listings by unit in DB
  const listingAgg = await prisma.$queryRaw`
    SELECT 
      fl.unit::text as "unit",
      COALESCE(SUM(fl."quantityTotal"), 0)::float as "listedQty",
      COUNT(fl.id)::int as "totalListings",
      COUNT(CASE WHEN fl.status = 'CANCELLED' THEN 1 END)::int as "cancelledListings",
      COUNT(CASE WHEN fl.status = 'EXPIRED' THEN 1 END)::int as "expiredListings"
    FROM "FoodListing" fl
    WHERE fl.status != 'DRAFT'
      ${includeDemo ? Prisma.empty : Prisma.sql`AND fl."isDemo" = false`}
    GROUP BY fl.unit
  `;

  let totalListingsCount = 0;
  let totalCancelledListings = 0;
  let totalExpiredListings = 0;

  for (const row of listingAgg) {
    if (byUnit[row.unit]) {
      byUnit[row.unit].listed = Number(row.listedQty) || 0;
    }
    totalListingsCount += Number(row.totalListings) || 0;
    totalCancelledListings += Number(row.cancelledListings) || 0;
    totalExpiredListings += Number(row.expiredListings) || 0;
  }

  // 2. Aggregate requests by unit in DB
  const requestAgg = await prisma.$queryRaw`
    SELECT 
      fl.unit::text as "unit",
      COUNT(dr.id)::int as "totalRequests",
      COALESCE(SUM(dr.quantity), 0)::float as "requestedQty",
      COALESCE(SUM(CASE WHEN dr.status IN ('COLLECTED', 'DELIVERED') THEN dr.quantity ELSE 0 END), 0)::float as "collectedQty",
      COALESCE(SUM(CASE WHEN dr.status = 'DELIVERED' THEN COALESCE(cr."quantityReceived", dr.quantity) ELSE 0 END), 0)::float as "deliveredQty",
      COALESCE(SUM(CASE WHEN dr.status IN ('FAILED', 'CANCELLED', 'EXPIRED') THEN dr.quantity ELSE 0 END), 0)::float as "failedQty"
    FROM "DonationRequest" dr
    JOIN "FoodListing" fl ON dr."listingId" = fl.id
    LEFT JOIN "CollectionRecord" cr ON cr."requestId" = dr.id
    WHERE 1=1
      ${includeDemo ? Prisma.empty : Prisma.sql`AND fl."isDemo" = false`}
    GROUP BY fl.unit
  `;

  for (const row of requestAgg) {
    if (byUnit[row.unit]) {
      byUnit[row.unit].requested = Number(row.requestedQty) || 0;
      byUnit[row.unit].collected = Number(row.collectedQty) || 0;
      byUnit[row.unit].delivered = Number(row.deliveredQty) || 0;
      byUnit[row.unit].failed = Number(row.failedQty) || 0;
      byUnit[row.unit].conversionRate =
        byUnit[row.unit].listed > 0
          ? Math.round((byUnit[row.unit].delivered / byUnit[row.unit].listed) * 100) / 100
          : 0;
    }
  }

  // 3. Operational velocity and participation via DB
  const [velocityAgg, participationAgg] = await Promise.all([
    prisma.$queryRaw`
      SELECT 
        AVG(EXTRACT(EPOCH FROM (sh."createdAt" - fl."createdAt")) / 60)::float as "avgListingToAccept",
        AVG(EXTRACT(EPOCH FROM (cr."deliveredAt" - sh."createdAt")) / 60)::float as "avgAcceptToDeliver",
        COUNT(CASE WHEN dr.status = 'DELIVERED' THEN 1 END)::int as "deliveredRequests",
        COUNT(CASE WHEN dr.status IN ('ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED') THEN 1 END)::int as "acceptedRequests",
        COUNT(CASE WHEN dr.status = 'FAILED' THEN 1 END)::int as "failedRequests",
        COUNT(CASE WHEN dr.status = 'CANCELLED' THEN 1 END)::int as "cancelledRequests",
        COUNT(CASE WHEN dr.status = 'EXPIRED' THEN 1 END)::int as "expiredRequests"
      FROM "DonationRequest" dr
      JOIN "FoodListing" fl ON dr."listingId" = fl.id
      LEFT JOIN "CollectionRecord" cr ON cr."requestId" = dr.id
      LEFT JOIN "StatusHistory" sh ON sh."requestId" = dr.id AND sh."toStatus" = 'ACCEPTED'
      WHERE 1=1
        ${includeDemo ? Prisma.empty : Prisma.sql`AND fl."isDemo" = false`}
    `,
    prisma.$queryRaw`
      SELECT 
        COUNT(DISTINCT fl."donorOrgId")::int as "activeDonorsWithListings",
        COUNT(DISTINCT dr."recipientOrgId")::int as "activeRecipientsWithDelivered"
      FROM "FoodListing" fl
      FULL OUTER JOIN "DonationRequest" dr ON dr."listingId" = fl.id AND dr.status = 'DELIVERED'
      WHERE fl.status != 'DRAFT'
        ${includeDemo ? Prisma.empty : Prisma.sql`AND fl."isDemo" = false`}
    `,
  ]);

  const vel = velocityAgg[0] || {};
  const part = participationAgg[0] || {};
  const acceptedRequests = Number(vel.acceptedRequests) || 0;
  const deliveredRequests = Number(vel.deliveredRequests) || 0;
  const completionRate =
    acceptedRequests > 0 ? Math.round((deliveredRequests / acceptedRequests) * 100) / 100 : 0;

  return {
    city: 'Jaipur, Rajasthan',
    timezone: 'Asia/Kolkata',
    byUnit,
    operationalVelocity: {
      totalListings: totalListingsCount,
      totalRequests: (Number(vel.acceptedRequests) || 0) + (Number(vel.failedRequests) || 0) + (Number(vel.cancelledRequests) || 0),
      deliveredTransfers: deliveredRequests,
      acceptedTransfers: acceptedRequests,
      completionRate,
      avgListingToAcceptanceMinutes:
        vel.avgListingToAccept != null ? Math.round(Number(vel.avgListingToAccept)) : null,
      avgAcceptanceToDeliveryMinutes:
        vel.avgAcceptToDeliver != null ? Math.round(Number(vel.avgAcceptToDeliver)) : null,
      counts: {
        failedRequests: Number(vel.failedRequests) || 0,
        cancelledRequests: Number(vel.cancelledRequests) || 0,
        expiredRequests: Number(vel.expiredRequests) || 0,
        cancelledListings: totalCancelledListings,
        expiredListings: totalExpiredListings,
      },
      participation: {
        activeDonorsWithListings: Number(part.activeDonorsWithListings) || 0,
        activeRecipientsWithDelivered: Number(part.activeRecipientsWithDelivered) || 0,
      },
    },
    principles: {
      humanConsumptionOnly: true,
      isolatedUnits: true,
      disclaimer: 'Measured values only; no estimates. Never converts or aggregates across units.',
    },
  };
};

/**
 * Returns platform time-series analytics grouped by day or week.
 * Only accessible by platform administrators.
 */
export const getAdminTimeseries = async (query = {}) => {
  const interval = query.interval === 'week' ? 'week' : 'day';
  const includeDemo = query.includeDemo === 'true';
  const fromDate = query.from ? new Date(query.from) : null;
  const toDate = query.to ? new Date(query.to) : null;

  const timeseries = await prisma.$queryRaw`
    SELECT 
      DATE_TRUNC(${Prisma.raw(`'${interval}'`)}, cr."deliveredAt") as "dateBucket",
      fl.unit::text as "unit",
      COUNT(dr.id)::int as "deliveredTransfers",
      COALESCE(SUM(COALESCE(cr."quantityReceived", dr.quantity)), 0)::float as "deliveredQuantity"
    FROM "CollectionRecord" cr
    JOIN "DonationRequest" dr ON cr."requestId" = dr.id
    JOIN "FoodListing" fl ON dr."listingId" = fl.id
    WHERE dr.status = 'DELIVERED'
      AND cr."deliveredAt" IS NOT NULL
      ${includeDemo ? Prisma.empty : Prisma.sql`AND fl."isDemo" = false`}
      ${fromDate ? Prisma.sql`AND cr."deliveredAt" >= ${fromDate}` : Prisma.empty}
      ${toDate ? Prisma.sql`AND cr."deliveredAt" <= ${toDate}` : Prisma.empty}
    GROUP BY 1, 2
    ORDER BY 1 ASC
  `;

  return {
    interval,
    timeseries: timeseries.map((t) => ({
      dateBucket: t.dateBucket ? new Date(t.dateBucket).toISOString() : null,
      unit: t.unit,
      deliveredTransfers: Number(t.deliveredTransfers) || 0,
      deliveredQuantity: Number(t.deliveredQuantity) || 0,
    })),
  };
};
