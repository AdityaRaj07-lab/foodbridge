import prisma from '../../db/prisma.js';
import { NotFoundError, ForbiddenError, ConflictError } from '../../utils/errors.js';
import { serializeListing, serializeListings } from '../../utils/serializers.js';
import { calculateHaversineDistanceKm, getBoundingBox } from '../../utils/geo.js';

export class ListingsService {
  async createListing(donorUser, data) {
    if (donorUser.role !== 'DONOR') {
      throw new ForbiddenError('Only donors can create food listings');
    }

    if (donorUser.organisation?.verificationStatus !== 'VERIFIED') {
      throw new ForbiddenError('Organisation verification is required before creating food listings');
    }

    const category = await prisma.foodCategory.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      throw new NotFoundError('Selected food category does not exist');
    }

    const {
      safetyDeclared,
      isPerishable,
      expiresAt,
      transportRequirements,
      handlingInstructions,
      ...listingData
    } = data;

    const newListing = await prisma.foodListing.create({
      data: {
        ...listingData,
        donorOrgId: donorUser.organisationId,
        createdById: donorUser.id,
        safetyDeclaredAt: safetyDeclared ? new Date() : null,
        status: safetyDeclared ? 'AVAILABLE' : 'DRAFT',
      },
      include: {
        donorOrg: true,
        category: true,
        requests: true,
      },
    });

    return serializeListing(newListing, donorUser);
  }

  async getListings(viewingUser, query = {}) {
    const {
      unit,
      categoryId,
      maxDistanceKm,
      lat,
      lng,
      deadlineBefore,
      status,
      page = 1,
      limit = 20,
    } = query;

    const where = {};

    // Role-based visibility
    if (viewingUser?.role === 'DONOR' && query.mine === 'true') {
      where.donorOrgId = viewingUser.organisationId;
      if (status) where.status = status;
    } else {
      // Public, recipients, or general browse: default to AVAILABLE unless admin specifies otherwise
      where.status = status || 'AVAILABLE';
      if (!status || status === 'AVAILABLE') {
        where.pickupDeadline = { gt: new Date() };
      }
    }

    if (unit) where.unit = unit;
    if (categoryId) where.categoryId = categoryId;
    if (deadlineBefore) {
      where.pickupDeadline = { ...where.pickupDeadline, lte: new Date(deadlineBefore) };
    }

    // Bounding box pre-filter for performance
    if (lat && lng && maxDistanceKm) {
      const box = getBoundingBox(lat, lng, maxDistanceKm);
      where.latitude = { gte: box.minLat, lte: box.maxLat };
      where.longitude = { gte: box.minLng, lte: box.maxLng };
    }

    const skip = (page - 1) * limit;

    const [total, listings] = await Promise.all([
      prisma.foodListing.count({ where }),
      prisma.foodListing.findMany({
        where,
        include: {
          donorOrg: true,
          category: true,
          requests: viewingUser?.organisationId
            ? { where: { recipientOrgId: viewingUser.organisationId } }
            : false,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    // Apply accurate distance calculation and filter if coordinates provided
    let results = serializeListings(listings, viewingUser);

    if (lat && lng) {
      results = results.map((item) => ({
        ...item,
        distanceKm: calculateHaversineDistanceKm(lat, lng, item.latitude, item.longitude),
      }));

      if (maxDistanceKm) {
        results = results.filter((item) => item.distanceKm <= maxDistanceKm);
      }

      // Sort by proximity
      results.sort((a, b) => a.distanceKm - b.distanceKm);
    }

    return {
      listings: results,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getListingById(id, viewingUser) {
    const listing = await prisma.foodListing.findUnique({
      where: { id },
      include: {
        donorOrg: true,
        category: true,
        requests: {
          include: {
            recipientOrg: true,
          },
        },
      },
    });

    if (!listing) {
      throw new NotFoundError('Food listing not found');
    }

    return serializeListing(listing, viewingUser);
  }

  async updateListing(id, donorUser, data) {
    const listing = await prisma.foodListing.findUnique({
      where: { id },
      include: { requests: true },
    });

    if (!listing) {
      throw new NotFoundError('Food listing not found');
    }

    if (listing.donorOrgId !== donorUser.organisationId) {
      throw new ForbiddenError('You can only update your own listings');
    }

    // Check if any accepted requests exist
    const hasAcceptedRequests = listing.requests.some((r) =>
      ['ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'].includes(r.status)
    );

    if (hasAcceptedRequests) {
      throw new ConflictError('Cannot modify listing after donation requests have been accepted');
    }

    const updated = await prisma.foodListing.update({
      where: { id },
      data,
      include: {
        donorOrg: true,
        category: true,
        requests: true,
      },
    });

    return serializeListing(updated, donorUser);
  }

  async publishListing(id, donorUser) {
    const listing = await prisma.foodListing.findUnique({
      where: { id },
    });

    if (!listing) {
      throw new NotFoundError('Food listing not found');
    }

    if (listing.donorOrgId !== donorUser.organisationId) {
      throw new ForbiddenError('You can only publish your own listings');
    }

    if (!listing.safetyDeclaredAt) {
      throw new ConflictError('Safety declaration required before publishing listing');
    }

    if (new Date(listing.pickupDeadline) <= new Date()) {
      throw new ConflictError('Pickup deadline has already passed');
    }

    const updated = await prisma.foodListing.update({
      where: { id },
      data: { status: 'AVAILABLE' },
      include: {
        donorOrg: true,
        category: true,
        requests: true,
      },
    });

    return serializeListing(updated, donorUser);
  }

  async cancelListing(id, donorUser, reason = 'Cancelled by donor') {
    const listing = await prisma.foodListing.findUnique({
      where: { id },
      include: { requests: true },
    });

    if (!listing) {
      throw new NotFoundError('Food listing not found');
    }

    if (listing.donorOrgId !== donorUser.organisationId && donorUser.role !== 'ADMIN') {
      throw new ForbiddenError('You can only cancel your own listings');
    }

    return await prisma.$transaction(async (tx) => {
      // 1. Update listing status
      const updated = await tx.foodListing.update({
        where: { id },
        data: { status: 'CANCELLED' },
        include: {
          donorOrg: true,
          category: true,
          requests: true,
        },
      });

      // 2. Cancel non-terminal requests and release holds
      const activeRequests = listing.requests.filter((r) =>
        ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED'].includes(r.status)
      );

      for (const req of activeRequests) {
        await tx.donationRequest.update({
          where: { id: req.id },
          data: {
            status: 'CANCELLED',
            failureReason: reason,
            holdExpiresAt: null,
          },
        });

        await tx.statusHistory.create({
          data: {
            requestId: req.id,
            fromStatus: req.status,
            toStatus: 'CANCELLED',
            actorId: donorUser.id,
            reason: 'Listing was cancelled by donor',
          },
        });
      }

      return serializeListing(updated, donorUser);
    });
  }

  async addPhoto(id, donorUser, photoUrl) {
    const listing = await prisma.foodListing.findUnique({
      where: { id },
    });

    if (!listing) {
      throw new NotFoundError('Food listing not found');
    }

    if (listing.donorOrgId !== donorUser.organisationId) {
      throw new ForbiddenError('You can only upload photos to your own listings');
    }

    const updated = await prisma.foodListing.update({
      where: { id },
      data: {
        photoUrls: {
          push: photoUrl,
        },
      },
      include: {
        donorOrg: true,
        category: true,
        requests: true,
      },
    });

    return serializeListing(updated, donorUser);
  }
}

export const listingsService = new ListingsService();
export default listingsService;
