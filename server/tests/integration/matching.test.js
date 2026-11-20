import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import prisma from '../../src/db/prisma.js';

describe('Matching Engine & Offers Integration Tests', () => {
  const timestamp = Date.now();
  const donorEmail = `donor_match_${timestamp}@test.local`;
  const recipient1Email = `rec1_match_${timestamp}@test.local`;
  const recipient2Email = `rec2_match_${timestamp}@test.local`;
  const otherDonorEmail = `other_donor_${timestamp}@test.local`;
  const defaultPassword = 'Password123!';

  let donorToken = '';
  let recipient1Token = '';
  let recipient2Token = '';
  let otherDonorToken = '';

  let donorOrgId = '';
  let recipient1OrgId = '';
  let recipient2OrgId = '';

  let categoryId = '';
  let listingId = '';

  beforeAll(async () => {
    // 1. Get food category
    const cat = await prisma.foodCategory.findFirst();
    categoryId = cat.id;

    // 2. Register Donor Org
    const donorRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: donorEmail,
        password: defaultPassword,
        fullName: 'Donor Chef',
        role: 'DONOR',
        organisation: {
          name: 'Grand Haveli Kitchen',
          type: 'RESTAURANT',
          addressLine: '12 MI Road',
          area: 'C Scheme',
          latitude: 26.9154,
          longitude: 75.8012,
          contactPhone: '9876543210',
        },
      });
    donorToken = donorRes.body.data.accessToken;
    donorOrgId = donorRes.body.data.organisation.id;

    await prisma.organisation.update({
      where: { id: donorOrgId },
      data: { verificationStatus: 'VERIFIED', verifiedAt: new Date() },
    });

    // 3. Register Other Donor Org (for authorization testing)
    const otherRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: otherDonorEmail,
        password: defaultPassword,
        fullName: 'Other Donor',
        role: 'DONOR',
        organisation: {
          name: 'Other Cafe',
          type: 'CAFE',
          addressLine: '50 Civil Lines',
          area: 'Civil Lines',
          latitude: 26.908,
          longitude: 75.79,
          contactPhone: '9876543211',
        },
      });
    otherDonorToken = otherRes.body.data.accessToken;

    // 4. Register Recipient 1 (verified, cap 30)
    const rec1Res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: recipient1Email,
        password: defaultPassword,
        fullName: 'Shelter Director 1',
        role: 'RECIPIENT',
        organisation: {
          name: 'Seva Shelter Alpha',
          type: 'SHELTER',
          addressLine: '15 Gopalbari',
          area: 'Gopalbari',
          latitude: 26.918,
          longitude: 75.795,
          contactPhone: '9876543220',
        },
      });
    recipient1Token = rec1Res.body.data.accessToken;
    recipient1OrgId = rec1Res.body.data.organisation.id;

    await prisma.organisation.update({
      where: { id: recipient1OrgId },
      data: { verificationStatus: 'VERIFIED', verifiedAt: new Date() },
    });

    // Set recipient 1 capacity to 30 PORTIONS
    await request(app)
      .put('/api/v1/recipients/me/capacities')
      .set('Authorization', `Bearer ${recipient1Token}`)
      .send({
        capacities: [{ unit: 'PORTIONS', maxPerDay: 30 }],
      });

    // Set recipient 1 accepted category
    await request(app)
      .put('/api/v1/recipients/me/categories')
      .set('Authorization', `Bearer ${recipient1Token}`)
      .send({
        categories: [{ categoryId, preferred: true }],
      });

    // 5. Register Recipient 2 (verified, cap 25)
    const rec2Res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: recipient2Email,
        password: defaultPassword,
        fullName: 'Community Pantry 2',
        role: 'RECIPIENT',
        organisation: {
          name: 'Jaipur Community Pantry',
          type: 'COMMUNITY_KITCHEN',
          addressLine: '22 Bani Park',
          area: 'Bani Park',
          latitude: 26.925,
          longitude: 75.79,
          contactPhone: '9876543221',
        },
      });
    recipient2Token = rec2Res.body.data.accessToken;
    recipient2OrgId = rec2Res.body.data.organisation.id;

    await prisma.organisation.update({
      where: { id: recipient2OrgId },
      data: { verificationStatus: 'VERIFIED', verifiedAt: new Date() },
    });

    await request(app)
      .put('/api/v1/recipients/me/capacities')
      .set('Authorization', `Bearer ${recipient2Token}`)
      .send({
        capacities: [{ unit: 'PORTIONS', maxPerDay: 25 }],
      });

    await request(app)
      .put('/api/v1/recipients/me/categories')
      .set('Authorization', `Bearer ${recipient2Token}`)
      .send({
        categories: [{ categoryId, preferred: true }],
      });

    // 6. Create and publish a FoodListing for 40 PORTIONS
    const now = new Date();
    const preparedAt = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
    const pickupDeadline = new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString();

    const listingRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        title: 'Dal Makhani and Rice Buffet',
        categoryId,
        quantityTotal: 40,
        unit: 'PORTIONS',
        isVegetarian: true,
        storageCondition: 'HOT_HELD',
        preparedAt,
        pickupDeadline,
        pickupAddressLine: '12 MI Road',
        pickupArea: 'C Scheme',
        latitude: 26.9154,
        longitude: 75.8012,
        safetyDeclared: true,
      });

    listingId = listingRes.body.data?.listing?.id || listingRes.body.data?.id;

    // Publish listing
    await request(app)
      .post(`/api/v1/listings/${listingId}/publish`)
      .set('Authorization', `Bearer ${donorToken}`);
  });

  afterAll(async () => {
    // Clean up test data
    if (listingId) {
      await prisma.match.deleteMany({ where: { listingId } });
      const reqs = await prisma.donationRequest.findMany({ where: { listingId }, select: { id: true } });
      const reqIds = reqs.map((r) => r.id);
      await prisma.statusHistory.deleteMany({ where: { requestId: { in: reqIds } } });
      await prisma.donationRequest.deleteMany({ where: { listingId } });
      await prisma.foodListing.delete({ where: { id: listingId } }).catch(() => {});
    }
  });

  describe('POST /api/v1/listings/:id/matches', () => {
    it('computes and stores suggestions with rank, components, and split plan', async () => {
      const res = await request(app)
        .post(`/api/v1/listings/${listingId}/matches`)
        .set('Authorization', `Bearer ${donorToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('listingId', listingId);
      expect(res.body).toHaveProperty('matches');
      expect(res.body).toHaveProperty('plan');
      expect(res.body.matches.length).toBeGreaterThanOrEqual(2);

      const eligibleMatches = res.body.matches.filter((m) => m.eligible);
      expect(eligibleMatches.length).toBeGreaterThanOrEqual(2);

      // Verify component breakdown is present
      const topMatch = eligibleMatches[0];
      expect(topMatch).toHaveProperty('score');
      expect(topMatch.components).toHaveProperty('proximity');
      expect(topMatch.components).toHaveProperty('quantityFit');
      expect(topMatch.components).toHaveProperty('deadlineSlack');
      expect(topMatch.components).toHaveProperty('categoryFit');
      expect(topMatch.components).toHaveProperty('availability');

      // Verify greedy split plan adds up to listing quantity
      expect(res.body.totalAllocated).toBe(40);
      expect(res.body.unallocatedQuantity).toBe(0);
    });

    it('denies access to non-donor non-admin user (403)', async () => {
      const res = await request(app)
        .post(`/api/v1/listings/${listingId}/matches`)
        .set('Authorization', `Bearer ${otherDonorToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/v1/listings/:id/matches', () => {
    it('retrieves previously computed match suggestions', async () => {
      const res = await request(app)
        .get(`/api/v1/listings/${listingId}/matches`)
        .set('Authorization', `Bearer ${donorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.listingId).toBe(listingId);
      expect(res.body.matches.length).toBeGreaterThanOrEqual(2);
      expect(res.body.plan.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('POST /api/v1/listings/:id/offers', () => {
    it('fails when offering to donor own organisation (400)', async () => {
      const res = await request(app)
        .post(`/api/v1/listings/${listingId}/offers`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({
          offers: [{ recipientOrgId: donorOrgId, quantity: 10 }],
        });

      expect(res.status).toBe(400);
    });

    it('fails when total offered quantity exceeds unallocated quantity (409 QUANTITY_EXCEEDED)', async () => {
      const res = await request(app)
        .post(`/api/v1/listings/${listingId}/offers`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({
          offers: [
            { recipientOrgId: recipient1OrgId, quantity: 30 },
            { recipientOrgId: recipient2OrgId, quantity: 20 }, // 30 + 20 = 50 > 40!
          ],
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('QUANTITY_EXCEEDED');
    });

    it('fails when offered quantity exceeds recipient remaining daily capacity (409 CAPACITY_EXCEEDED)', async () => {
      // Recipient 2 has maxPerDay 25
      const res = await request(app)
        .post(`/api/v1/listings/${listingId}/offers`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({
          offers: [{ recipientOrgId: recipient2OrgId, quantity: 35 }],
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CAPACITY_EXCEEDED');
    });

    it('successfully creates offers, holds quantity, logs status history, and notifies recipients', async () => {
      // Offer 20 to Recipient 1 (cap 30) and 15 to Recipient 2 (cap 25) -> total 35 <= 40
      const res = await request(app)
        .post(`/api/v1/listings/${listingId}/offers`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({
          offers: [
            { recipientOrgId: recipient1OrgId, quantity: 20 },
            { recipientOrgId: recipient2OrgId, quantity: 15 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.offers).toHaveLength(2);

      const off1 = res.body.offers.find((o) => o.recipientOrgId === recipient1OrgId);
      expect(off1.quantity).toBe(20);
      expect(off1.status).toBe('REQUESTED');
      expect(off1.holdExpiresAt).toBeDefined();

      // Check StatusHistory in DB
      const history = await prisma.statusHistory.findMany({
        where: { requestId: off1.id },
      });
      expect(history).toHaveLength(1);
      expect(history[0].toStatus).toBe('REQUESTED');

      // Check Notification was delivered to Recipient 1's coordinator
      const user1 = await prisma.user.findUnique({ where: { email: recipient1Email } });
      const notif = await prisma.notification.findFirst({
        where: { userId: user1.id, type: 'DONATION_OFFER' },
      });
      expect(notif).toBeDefined();
      expect(notif.title).toMatch(/offer/i);
    });

    it('prevents duplicate active request from same recipient (409 CONFLICT)', async () => {
      // Recipient 1 already has an active offer
      const res = await request(app)
        .post(`/api/v1/listings/${listingId}/offers`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({
          offers: [{ recipientOrgId: recipient1OrgId, quantity: 5 }],
        });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toMatch(/already has an active request/i);
    });
  });

  describe('Concurrency & Transaction Integrity (Section 14)', () => {
    it('handles concurrent offers cleanly and guarantees no over-allocation via FOR UPDATE row lock', async () => {
      // We have 40 total, 35 already held. Remaining = 5.
      // Register two new recipients each with capacity 10.
      const rec3Res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: `rec3_match_${Date.now()}@test.local`,
          password: defaultPassword,
          fullName: 'Shelter 3',
          role: 'RECIPIENT',
          organisation: {
            name: 'Shelter 3',
            type: 'SHELTER',
            addressLine: '100 Station Road',
            area: 'Station',
            latitude: 26.92,
            longitude: 75.8,
            contactPhone: '9876543230',
          },
        });
      const rec3OrgId = rec3Res.body.data.organisation.id;
      const rec3Token = rec3Res.body.data.accessToken;

      await prisma.organisation.update({
        where: { id: rec3OrgId },
        data: { verificationStatus: 'VERIFIED', verifiedAt: new Date() },
      });
      await request(app)
        .put('/api/v1/recipients/me/capacities')
        .set('Authorization', `Bearer ${rec3Token}`)
        .send({ capacities: [{ unit: 'PORTIONS', maxPerDay: 20 }] });

      const rec4Res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: `rec4_match_${Date.now()}@test.local`,
          password: defaultPassword,
          fullName: 'Shelter 4',
          role: 'RECIPIENT',
          organisation: {
            name: 'Shelter 4',
            type: 'SHELTER',
            addressLine: '102 Station Road',
            area: 'Station',
            latitude: 26.921,
            longitude: 75.801,
            contactPhone: '9876543231',
          },
        });
      const rec4OrgId = rec4Res.body.data.organisation.id;
      const rec4Token = rec4Res.body.data.accessToken;

      await prisma.organisation.update({
        where: { id: rec4OrgId },
        data: { verificationStatus: 'VERIFIED', verifiedAt: new Date() },
      });
      await request(app)
        .put('/api/v1/recipients/me/capacities')
        .set('Authorization', `Bearer ${rec4Token}`)
        .send({ capacities: [{ unit: 'PORTIONS', maxPerDay: 20 }] });

      // Remaining unallocated is 5.
      // Simultaneously fire two offers for 5 portions each to Recipient 3 and Recipient 4.
      // Exactly ONE must succeed (201) and ONE must fail with 409 QUANTITY_EXCEEDED!
      const [attempt1, attempt2] = await Promise.all([
        request(app)
          .post(`/api/v1/listings/${listingId}/offers`)
          .set('Authorization', `Bearer ${donorToken}`)
          .send({ offers: [{ recipientOrgId: rec3OrgId, quantity: 5 }] }),
        request(app)
          .post(`/api/v1/listings/${listingId}/offers`)
          .set('Authorization', `Bearer ${donorToken}`)
          .send({ offers: [{ recipientOrgId: rec4OrgId, quantity: 5 }] }),
      ]);

      const statuses = [attempt1.status, attempt2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const failedAttempt = attempt1.status === 409 ? attempt1 : attempt2;
      expect(failedAttempt.body.error.code).toBe('QUANTITY_EXCEEDED');

      // Verify in DB that total allocated strictly equals 40 and does not exceed it
      const finalRequests = await prisma.donationRequest.findMany({
        where: {
          listingId,
          status: { in: ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'] },
        },
      });

      const totalHeld = finalRequests.reduce((sum, r) => sum + Number(r.quantity), 0);
      expect(totalHeld).toBe(40);
    });
  });
});
