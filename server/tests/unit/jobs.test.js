import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import prisma from '../../src/db/prisma.js';
import { runExpireHolds } from '../../src/jobs/expireHolds.job.js';
import { runExpireListings } from '../../src/jobs/expireListings.job.js';
import { runWidenNotifications } from '../../src/jobs/widenNotifications.job.js';
import { runDeadlineReminders } from '../../src/jobs/deadlineReminders.job.js';

describe('Scheduled Background Jobs (Section 14 Items 7 & 8)', () => {
  const ts = Date.now();
  let donorOrgId = '';
  let recipientOrgId = '';
  let categoryId = '';
  let testListingId = '';
  let testRequestId = '';
  let donorUserId = '';
  let recipientUserId = '';

  beforeAll(async () => {
    // 1. Get food category
    const cat = await prisma.foodCategory.findFirst();
    categoryId = cat.id;

    // 2. Create Donor Org & User
    const donorOrg = await prisma.organisation.create({
      data: {
        name: `Job Donor Org ${ts}`,
        type: 'RESTAURANT',
        addressLine: '12 Airport Road',
        area: 'Sanganer',
        latitude: 26.82,
        longitude: 75.8,
        contactPhone: '9829000001',
        verificationStatus: 'VERIFIED',
      },
    });
    donorOrgId = donorOrg.id;

    const donorUser = await prisma.user.create({
      data: {
        email: `job_donor_${ts}@test.local`,
        passwordHash: 'dummy',
        fullName: 'Donor Chef',
        role: 'DONOR',
        organisationId: donorOrgId,
      },
    });
    donorUserId = donorUser.id;

    // 3. Create Recipient Org & User
    const recipientOrg = await prisma.organisation.create({
      data: {
        name: `Job Recipient Org ${ts}`,
        type: 'SHELTER',
        addressLine: '50 Malviya Nagar',
        area: 'Malviya Nagar',
        latitude: 26.85,
        longitude: 75.81, // ~4 km away
        contactPhone: '9829000002',
        verificationStatus: 'VERIFIED',
        recipientProfile: {
          create: {
            serviceRadiusKm: 10,
            isAcceptingFood: true,
          },
        },
      },
    });
    recipientOrgId = recipientOrg.id;

    const recipientUser = await prisma.user.create({
      data: {
        email: `job_rec_${ts}@test.local`,
        passwordHash: 'dummy',
        fullName: 'Shelter Director',
        role: 'RECIPIENT',
        organisationId: recipientOrgId,
      },
    });
    recipientUserId = recipientUser.id;
  });

  afterAll(async () => {
    // Cleanup notifications first to prevent foreign key restriction on User
    await prisma.notification.deleteMany({ where: { userId: { in: [donorUserId, recipientUserId] } } });
    if (testListingId) {
      await prisma.notification.deleteMany({ where: { linkPath: { contains: testListingId } } });
      const reqs = await prisma.donationRequest.findMany({ where: { listingId: testListingId }, select: { id: true } });
      const rIds = reqs.map((r) => r.id);
      await prisma.statusHistory.deleteMany({ where: { requestId: { in: rIds } } });
      await prisma.donationRequest.deleteMany({ where: { listingId: testListingId } });
      await prisma.foodListing.delete({ where: { id: testListingId } }).catch(() => {});
    }
    await prisma.user.deleteMany({ where: { id: { in: [donorUserId, recipientUserId] } } });
    await prisma.recipientProfile.deleteMany({ where: { organisationId: recipientOrgId } });
    await prisma.organisation.deleteMany({ where: { id: { in: [donorOrgId, recipientOrgId] } } });
  });

  describe('runExpireHolds', () => {
    it('expires requests whose holdExpiresAt has passed and reverts FULLY_ALLOCATED listing to AVAILABLE', async () => {
      const now = new Date();
      // Create listing
      const listing = await prisma.foodListing.create({
        data: {
          donorOrgId,
          createdById: donorUserId,
          title: 'Hold Expiry Test Food',
          categoryId,
          quantityTotal: 10,
          unit: 'PORTIONS',
          isVegetarian: true,
          storageCondition: 'ROOM_TEMP',
          preparedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
          pickupDeadline: new Date(now.getTime() + 4 * 60 * 60 * 1000),
          pickupAddressLine: '12 Airport Road',
          pickupArea: 'Sanganer',
          latitude: 26.82,
          longitude: 75.8,
          status: 'FULLY_ALLOCATED',
        },
      });
      testListingId = listing.id;

      // Create request with expired hold (10 minutes ago)
      const expiredHold = await prisma.donationRequest.create({
        data: {
          listingId: listing.id,
          recipientOrgId,
          initiatedBy: 'DONOR',
          quantity: 10,
          status: 'REQUESTED',
          holdExpiresAt: new Date(now.getTime() - 10 * 60 * 1000),
        },
      });
      testRequestId = expiredHold.id;

      // Run expire holds job
      const result = await runExpireHolds(now);
      expect(result.count).toBeGreaterThanOrEqual(1);

      // Verify request transitioned to EXPIRED
      const updatedReq = await prisma.donationRequest.findUnique({
        where: { id: expiredHold.id },
      });
      expect(updatedReq.status).toBe('EXPIRED');
      expect(updatedReq.holdExpiresAt).toBeNull();

      // Verify StatusHistory was created
      const history = await prisma.statusHistory.findFirst({
        where: { requestId: expiredHold.id, toStatus: 'EXPIRED' },
      });
      expect(history).toBeDefined();
      expect(history.reason).toMatch(/hold expired/i);

      // Verify listing reverted to AVAILABLE because hold was released
      const updatedListing = await prisma.foodListing.findUnique({
        where: { id: listing.id },
      });
      expect(updatedListing.status).toBe('AVAILABLE');
    });
  });

  describe('runExpireListings', () => {
    it('expires listings past pickup deadline and transitions any uncollected requests to EXPIRED', async () => {
      const now = new Date();
      // Create listing whose deadline passed 5 minutes ago
      const expiredListing = await prisma.foodListing.create({
        data: {
          donorOrgId,
          createdById: donorUserId,
          title: 'Past Deadline Food',
          categoryId,
          quantityTotal: 25,
          unit: 'PORTIONS',
          isVegetarian: true,
          storageCondition: 'ROOM_TEMP',
          preparedAt: new Date(now.getTime() - 5 * 60 * 60 * 1000),
          pickupDeadline: new Date(now.getTime() - 5 * 60 * 1000), // Past!
          pickupAddressLine: '12 Airport Road',
          pickupArea: 'Sanganer',
          latitude: 26.82,
          longitude: 75.8,
          status: 'AVAILABLE',
        },
      });

      // Create an accepted uncollected request
      const uncollectedReq = await prisma.donationRequest.create({
        data: {
          listingId: expiredListing.id,
          recipientOrgId,
          initiatedBy: 'RECIPIENT',
          quantity: 15,
          status: 'ACCEPTED',
        },
      });

      // Run job
      const res = await runExpireListings(now);
      expect(res.listingsExpired).toBeGreaterThanOrEqual(1);
      expect(res.requestsExpired).toBeGreaterThanOrEqual(1);

      // Verify listing is EXPIRED
      const updatedListing = await prisma.foodListing.findUnique({
        where: { id: expiredListing.id },
      });
      expect(updatedListing.status).toBe('EXPIRED');

      // Verify request is EXPIRED with StatusHistory
      const updatedReq = await prisma.donationRequest.findUnique({
        where: { id: uncollectedReq.id },
      });
      expect(updatedReq.status).toBe('EXPIRED');

      const hist = await prisma.statusHistory.findFirst({
        where: { requestId: uncollectedReq.id, toStatus: 'EXPIRED' },
      });
      expect(hist).toBeDefined();
      expect(hist.reason).toMatch(/pickup deadline/i);

      // Clean up
      await prisma.statusHistory.deleteMany({ where: { requestId: uncollectedReq.id } });
      await prisma.donationRequest.delete({ where: { id: uncollectedReq.id } });
      await prisma.foodListing.delete({ where: { id: expiredListing.id } });
    });
  });

  describe('runWidenNotifications', () => {
    it('dispatches widened notifications for AVAILABLE surplus published > 15m ago', async () => {
      const now = new Date();
      // Create listing created 20 minutes ago with 2 hours deadline
      const listing = await prisma.foodListing.create({
        data: {
          donorOrgId,
          createdById: donorUserId,
          title: 'Surplus Ready For Widening',
          categoryId,
          quantityTotal: 50,
          unit: 'PORTIONS',
          isVegetarian: true,
          storageCondition: 'ROOM_TEMP',
          preparedAt: new Date(now.getTime() - 60 * 60 * 1000),
          pickupDeadline: new Date(now.getTime() + 2 * 60 * 60 * 1000),
          pickupAddressLine: '12 Airport Road',
          pickupArea: 'Sanganer',
          latitude: 26.82,
          longitude: 75.8,
          status: 'AVAILABLE',
          createdAt: new Date(now.getTime() - 20 * 60 * 1000), // 20m ago!
        },
      });

      const res = await runWidenNotifications(now);
      expect(res.notificationsSent).toBeGreaterThanOrEqual(1);

      // Verify notification created for recipient user
      const notif = await prisma.notification.findFirst({
        where: {
          userId: recipientUserId,
          type: 'SURPLUS_WIDENED',
          linkPath: `/listings/${listing.id}`,
        },
      });
      expect(notif).toBeDefined();
      expect(notif.title).toMatch(/area/i);

      // Clean up
      await prisma.notification.deleteMany({ where: { linkPath: `/listings/${listing.id}` } });
      await prisma.foodListing.delete({ where: { id: listing.id } });
    });
  });

  describe('runDeadlineReminders', () => {
    it('dispatches urgent reminders 30m before pickup deadline for uncollected requests', async () => {
      const now = new Date();
      // Listing with deadline exactly 28 minutes from now
      const listing = await prisma.foodListing.create({
        data: {
          donorOrgId,
          createdById: donorUserId,
          title: 'Food Expiring in 28 Minutes',
          categoryId,
          quantityTotal: 20,
          unit: 'PORTIONS',
          isVegetarian: true,
          storageCondition: 'ROOM_TEMP',
          preparedAt: new Date(now.getTime() - 60 * 60 * 1000),
          pickupDeadline: new Date(now.getTime() + 28 * 60 * 1000), // 28 mins!
          pickupAddressLine: '12 Airport Road',
          pickupArea: 'Sanganer',
          latitude: 26.82,
          longitude: 75.8,
          status: 'AVAILABLE',
        },
      });

      const req = await prisma.donationRequest.create({
        data: {
          listingId: listing.id,
          recipientOrgId,
          initiatedBy: 'RECIPIENT',
          quantity: 20,
          status: 'PICKUP_SCHEDULED',
        },
      });

      const res = await runDeadlineReminders(now);
      expect(res.remindersSent).toBeGreaterThanOrEqual(1);

      // Verify reminder notification was sent
      const notif = await prisma.notification.findFirst({
        where: {
          userId: recipientUserId,
          type: 'DEADLINE_APPROACHING',
          linkPath: `/requests/${req.id}`,
        },
      });
      expect(notif).toBeDefined();

      // Clean up
      await prisma.notification.deleteMany({ where: { linkPath: `/requests/${req.id}` } });
      await prisma.donationRequest.delete({ where: { id: req.id } });
      await prisma.foodListing.delete({ where: { id: listing.id } });
    });
  });
});
