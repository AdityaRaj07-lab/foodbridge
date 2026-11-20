import prisma from '../../db/prisma.js';
import { NotFoundError, ValidationError, ConflictError } from '../../utils/errors.js';

/**
 * Returns summary platform metrics for the administrative oversight dashboard.
 */
export const getAdminStats = async () => {
  const [
    totalUsers,
    donorUsers,
    recipientUsers,
    totalOrgs,
    pendingOrgs,
    verifiedOrgs,
    suspendedOrgs,
    totalListings,
    availableListings,
    completedListings,
    totalRequests,
    deliveredRequests,
    openReports,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'DONOR' } }),
    prisma.user.count({ where: { role: 'RECIPIENT' } }),
    prisma.organisation.count(),
    prisma.organisation.count({ where: { verificationStatus: 'PENDING' } }),
    prisma.organisation.count({ where: { verificationStatus: 'VERIFIED' } }),
    prisma.organisation.count({ where: { verificationStatus: 'SUSPENDED' } }),
    prisma.foodListing.count(),
    prisma.foodListing.count({ where: { status: 'AVAILABLE' } }),
    prisma.foodListing.count({ where: { status: 'COMPLETED' } }),
    prisma.donationRequest.count(),
    prisma.donationRequest.count({ where: { status: 'DELIVERED' } }),
    prisma.issueReport.count({ where: { status: 'OPEN' } }),
  ]);

  return {
    users: { total: totalUsers, donors: donorUsers, recipients: recipientUsers },
    organisations: { total: totalOrgs, pending: pendingOrgs, verified: verifiedOrgs, suspended: suspendedOrgs },
    listings: { total: totalListings, available: availableListings, completed: completedListings },
    requests: { total: totalRequests, delivered: deliveredRequests },
    reports: { open: openReports },
  };
};

/**
 * Lists users with filtering and pagination.
 */
export const listUsers = async (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const where = {};
  if (query.role) where.role = query.role;
  if (query.search) {
    where.OR = [
      { fullName: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        organisation: { select: { id: true, name: true, verificationStatus: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return { users, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } };
};

/**
 * Lists organisations with filtering and pagination.
 */
export const listOrganisations = async (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const where = {};
  if (query.status) where.verificationStatus = query.status;
  if (query.type) where.type = query.type;
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { area: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [organisations, total] = await Promise.all([
    prisma.organisation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        _count: { select: { users: true, listings: true } },
      },
    }),
    prisma.organisation.count({ where }),
  ]);

  return { organisations, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } };
};

/**
 * Lists listings for admin oversight.
 */
export const listListings = async (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const where = {};
  if (query.status) where.status = query.status;
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { pickupArea: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [listings, total] = await Promise.all([
    prisma.foodListing.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        donorOrg: { select: { id: true, name: true, area: true, verificationStatus: true } },
        category: { select: { id: true, name: true } },
        _count: { select: { requests: true } },
      },
    }),
    prisma.foodListing.count({ where }),
  ]);

  return {
    listings: listings.map((l) => ({ ...l, quantityTotal: Number(l.quantityTotal) })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  };
};

/**
 * Suspends an organisation with mandatory reason and AdminAction log.
 * Section 14 Item 11: Suspension requires reason and writes AdminAction.
 */
export const suspendOrganisation = async (orgId, adminUser, { reason }) => {
  if (!reason || reason.trim().length < 5) {
    throw new ValidationError('A mandatory suspension reason of at least 5 characters is required');
  }

  const org = await prisma.organisation.findUnique({
    where: { id: orgId },
    include: {
      users: { where: { isActive: true } },
    },
  });

  if (!org) {
    throw new NotFoundError('Organisation not found');
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Update verificationStatus to SUSPENDED
    const updated = await tx.organisation.update({
      where: { id: orgId },
      data: { verificationStatus: 'SUSPENDED' },
    });

    // 2. Log AdminAction
    await tx.adminAction.create({
      data: {
        adminId: adminUser.id,
        action: 'SUSPEND_ORG',
        targetType: 'Organisation',
        targetId: orgId,
        reason,
      },
    });

    // 3. Cancel any active listings of this donor org and release holds
    const activeListings = await tx.foodListing.findMany({
      where: {
        donorOrgId: orgId,
        status: { in: ['DRAFT', 'AVAILABLE', 'FULLY_ALLOCATED'] },
      },
      include: {
        requests: {
          where: { status: { in: ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED'] } },
        },
      },
    });

    for (const listing of activeListings) {
      await tx.foodListing.update({
        where: { id: listing.id },
        data: { status: 'CANCELLED' },
      });

      for (const req of listing.requests) {
        await tx.donationRequest.update({
          where: { id: req.id },
          data: {
            status: 'CANCELLED',
            holdExpiresAt: null,
            failureReason: `Donor organisation suspended by administrator: ${reason}`,
          },
        });

        await tx.statusHistory.create({
          data: {
            requestId: req.id,
            fromStatus: req.status,
            toStatus: 'CANCELLED',
            actorId: adminUser.id,
            reason: `Donor organisation suspended: ${reason}`,
          },
        });
      }
    }

    // 4. Notify organisation users
    for (const u of org.users) {
      await tx.notification.create({
        data: {
          userId: u.id,
          type: 'ORGANISATION_SUSPENDED',
          title: 'Organisation Suspended',
          body: `Your organisation has been suspended by the platform administrator. Reason: ${reason}`,
          linkPath: '/profile',
        },
      });
    }

    return updated;
  });
};

/**
 * Suspends an individual surplus food listing.
 */
export const suspendListing = async (listingId, adminUser, { reason }) => {
  if (!reason || reason.trim().length < 5) {
    throw new ValidationError('A mandatory suspension reason of at least 5 characters is required');
  }

  const listing = await prisma.foodListing.findUnique({
    where: { id: listingId },
    include: {
      donorOrg: { include: { users: { where: { isActive: true } } } },
      requests: {
        where: { status: { in: ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED'] } },
        include: { recipientOrg: { include: { users: { where: { isActive: true } } } } },
      },
    },
  });

  if (!listing) {
    throw new NotFoundError('Food listing not found');
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Mark listing as CANCELLED
    const updated = await tx.foodListing.update({
      where: { id: listingId },
      data: { status: 'CANCELLED' },
    });

    // 2. Log AdminAction
    await tx.adminAction.create({
      data: {
        adminId: adminUser.id,
        action: 'SUSPEND_LISTING',
        targetType: 'FoodListing',
        targetId: listingId,
        reason,
      },
    });

    // 3. Cancel active requests and release holds
    for (const req of listing.requests) {
      await tx.donationRequest.update({
        where: { id: req.id },
        data: {
          status: 'CANCELLED',
          holdExpiresAt: null,
          failureReason: `Listing suspended by administrator: ${reason}`,
        },
      });

      await tx.statusHistory.create({
        data: {
          requestId: req.id,
          fromStatus: req.status,
          toStatus: 'CANCELLED',
          actorId: adminUser.id,
          reason: `Listing suspended by administrator: ${reason}`,
        },
      });

      for (const recUser of req.recipientOrg?.users || []) {
        await tx.notification.create({
          data: {
            userId: recUser.id,
            type: 'REQUEST_CANCELLED',
            title: 'Donation Request Cancelled',
            body: `Food listing "${listing.title}" was suspended by administrator. Reason: ${reason}`,
            linkPath: `/requests/${req.id}`,
          },
        });
      }
    }

    // 4. Notify donor users
    for (const dUser of listing.donorOrg?.users || []) {
      await tx.notification.create({
        data: {
          userId: dUser.id,
          type: 'LISTING_SUSPENDED',
          title: 'Food Listing Suspended',
          body: `Your listing "${listing.title}" was suspended by administrator. Reason: ${reason}`,
          linkPath: `/listings/${listing.id}`,
        },
      });
    }

    return updated;
  });
};

/**
 * Returns administrative audit log.
 */
export const listAdminActions = async (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [actions, total] = await Promise.all([
    prisma.adminAction.findMany({
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        admin: { select: { id: true, fullName: true, email: true } },
      },
    }),
    prisma.adminAction.count(),
  ]);

  return { actions, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } };
};
