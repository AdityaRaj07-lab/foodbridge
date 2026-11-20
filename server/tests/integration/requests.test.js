import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import prisma from '../../src/db/prisma.js';

describe('Pickup & Collection Workflow Integration Tests (Phase 6)', () => {
  const ts = Date.now();
  const donorEmail = `donor_req_${ts}@test.local`;
  const recipientEmail = `rec_req_${ts}@test.local`;
  const defaultPassword = 'Password123!';

  let donorToken = '';
  let recipientToken = '';
  let donorOrgId = '';
  let recipientOrgId = '';
  let categoryId = '';
  let listingId = '';
  let requestId = '';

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
        fullName: 'Master Chef Ramesh',
        role: 'DONOR',
        organisation: {
          name: 'Ramesh Kitchen',
          type: 'RESTAURANT',
          addressLine: '45 Station Road, Exact Flat 2B',
          area: 'Sindhi Camp',
          latitude: 26.9201,
          longitude: 75.8005,
          contactPhone: '9829012345',
        },
      });
    donorToken = donorRes.body.data.accessToken;
    donorOrgId = donorRes.body.data.organisation.id;

    await prisma.organisation.update({
      where: { id: donorOrgId },
      data: { verificationStatus: 'VERIFIED', verifiedAt: new Date() },
    });

    // 3. Register Recipient Org
    const recRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: recipientEmail,
        password: defaultPassword,
        fullName: 'Sister Anita',
        role: 'RECIPIENT',
        organisation: {
          name: 'Mother Teresa Home',
          type: 'SHELTER',
          addressLine: '12 Hathroi Fort Road',
          area: 'Hathroi',
          latitude: 26.915,
          longitude: 75.795,
          contactPhone: '9829099999',
        },
      });
    recipientToken = recRes.body.data.accessToken;
    recipientOrgId = recRes.body.data.organisation.id;

    await prisma.organisation.update({
      where: { id: recipientOrgId },
      data: { verificationStatus: 'VERIFIED', verifiedAt: new Date() },
    });

    // Set recipient capacity to 50 PORTIONS
    await request(app)
      .put('/api/v1/recipients/me/capacities')
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({
        capacities: [{ unit: 'PORTIONS', maxPerDay: 50 }],
      });

    // 4. Create and publish Listing for 30 PORTIONS
    const now = new Date();
    const preparedAt = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
    const pickupDeadline = new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString();

    const listingRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        title: 'Nutritious Khichdi and Sabzi',
        categoryId,
        quantityTotal: 30,
        unit: 'PORTIONS',
        isVegetarian: true,
        storageCondition: 'HOT_HELD',
        preparedAt,
        pickupDeadline,
        pickupAddressLine: '45 Station Road, Exact Flat 2B',
        pickupArea: 'Sindhi Camp',
        latitude: 26.9201,
        longitude: 75.8005,
        safetyDeclared: true,
      });

    listingId = listingRes.body.data?.listing?.id || listingRes.body.data?.id;

    await request(app)
      .post(`/api/v1/listings/${listingId}/publish`)
      .set('Authorization', `Bearer ${donorToken}`);
  });

  afterAll(async () => {
    if (listingId) {
      const reqs = await prisma.donationRequest.findMany({ where: { listingId }, select: { id: true } });
      const reqIds = reqs.map((r) => r.id);
      await prisma.feedback.deleteMany({ where: { requestId: { in: reqIds } } });
      await prisma.collectionRecord.deleteMany({ where: { requestId: { in: reqIds } } });
      await prisma.pickupSchedule.deleteMany({ where: { requestId: { in: reqIds } } });
      await prisma.statusHistory.deleteMany({ where: { requestId: { in: reqIds } } });
      await prisma.donationRequest.deleteMany({ where: { listingId } });
      await prisma.foodListing.delete({ where: { id: listingId } }).catch(() => {});
    }
  });

  describe('Step 1: Recipient Request Creation & Validation', () => {
    it('fails when recipient does not acknowledge food safety inspection obligation', async () => {
      const res = await request(app)
        .post(`/api/v1/listings/${listingId}/requests`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({
          quantity: 15,
          recipientAckInspection: false,
        });

      expect(res.status).toBe(400);
      expect(JSON.stringify(res.body.error)).toMatch(/acknowledge/i);
    });

    it('successfully creates request with held quantity, history, and approximate location', async () => {
      const res = await request(app)
        .post(`/api/v1/listings/${listingId}/requests`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({
          quantity: 15,
          recipientAckInspection: true,
          note: 'For evening community dinner',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.request).toBeDefined();
      expect(res.body.data.request.status).toBe('REQUESTED');
      expect(res.body.data.request.quantity).toBe(15);
      expect(res.body.data.request.holdExpiresAt).toBeDefined();

      requestId = res.body.data.request.id;

      // Privacy verification: While REQUESTED, exact address is hidden
      const getRes = await request(app)
        .get(`/api/v1/requests/${requestId}`)
        .set('Authorization', `Bearer ${recipientToken}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.data.request.listing.pickupAddressLine).toBeNull();
      expect(getRes.body.data.request.listing.isApproximateLocation).toBe(true);
      expect(getRes.body.data.request.listing.donorOrg.contactPhone).toBeNull();
    });

    it('prevents duplicate active request from same recipient (409 CONFLICT)', async () => {
      const res = await request(app)
        .post(`/api/v1/listings/${listingId}/requests`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({
          quantity: 5,
          recipientAckInspection: true,
        });

      expect(res.status).toBe(409);
    });
  });

  describe('Step 2: Counterpart Accept & Privacy Release', () => {
    it('prevents unauthorized recipient from accepting their own request (403)', async () => {
      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/accept`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({});

      expect(res.status).toBe(403);
    });

    it('donor accepts request: clears hold expiry and reveals exact address', async () => {
      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/accept`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({ note: 'Accepted, will keep hot' });

      expect(res.status).toBe(200);
      expect(res.body.data.request.status).toBe('ACCEPTED');
      expect(res.body.data.request.holdExpiresAt).toBeNull();

      // Privacy release: Exact address and contact phone are now revealed!
      const detailRes = await request(app)
        .get(`/api/v1/requests/${requestId}`)
        .set('Authorization', `Bearer ${recipientToken}`);

      expect(detailRes.status).toBe(200);
      expect(detailRes.body.data.request.listing.pickupAddressLine).toBe('45 Station Road, Exact Flat 2B');
      expect(detailRes.body.data.request.listing.isApproximateLocation).toBe(false);
      expect(detailRes.body.data.request.listing.donorOrg.contactPhone).toBe('9829012345');
    });
  });

  describe('Step 3: Pickup Scheduling', () => {
    it('fails when pickup windowEnd exceeds safe collection deadline', async () => {
      const farFuture = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const farFutureEnd = new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString();

      const res = await request(app)
        .put(`/api/v1/requests/${requestId}/pickup`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({
          windowStart: farFuture,
          windowEnd: farFutureEnd,
          collectorType: 'VOLUNTEER',
          collectorName: 'Vijay Kumar',
          collectorPhone: '9829011111',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/deadline/i);
    });

    it('successfully schedules pickup and transitions to PICKUP_SCHEDULED', async () => {
      const now = new Date();
      const windowStart = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
      const windowEnd = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString();

      const res = await request(app)
        .put(`/api/v1/requests/${requestId}/pickup`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({
          windowStart,
          windowEnd,
          collectorType: 'VOLUNTEER',
          collectorName: 'Vijay Kumar',
          collectorPhone: '9829011111',
          notes: 'Will bring insulated thermal containers',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.pickup).toBeDefined();
      expect(res.body.data.pickup.collectorName).toBe('Vijay Kumar');

      // Verify request transitioned to PICKUP_SCHEDULED
      const getRes = await request(app)
        .get(`/api/v1/requests/${requestId}`)
        .set('Authorization', `Bearer ${recipientToken}`);

      expect(getRes.body.data.request.status).toBe('PICKUP_SCHEDULED');
    });
  });

  describe('Step 4: Two-Sided Handover: Collected & Delivered', () => {
    it('prevents recipient from confirming collected (403)', async () => {
      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/collected`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({ notes: 'Trying to confirm collected myself' });

      expect(res.status).toBe(403);
    });

    it('donor confirms collected: records timestamp and transitions to COLLECTED', async () => {
      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/collected`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({ notes: 'Handed over in hot condition' });

      expect(res.status).toBe(200);
      expect(res.body.data.collection.collectedAt).toBeDefined();

      const getRes = await request(app)
        .get(`/api/v1/requests/${requestId}`)
        .set('Authorization', `Bearer ${donorToken}`);

      expect(getRes.body.data.request.status).toBe('COLLECTED');
    });

    it('prevents donor from confirming delivered (403)', async () => {
      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/delivered`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({ quantityReceived: 15 });

      expect(res.status).toBe(403);
    });

    it('recipient confirms delivered with inspected quantity: transitions to DELIVERED', async () => {
      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/delivered`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({
          quantityReceived: 15,
          note: 'Inspected upon arrival: hot, fresh, sealed containers',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.collection.deliveredAt).toBeDefined();
      expect(Number(res.body.data.collection.quantityReceived)).toBe(15);

      const getRes = await request(app)
        .get(`/api/v1/requests/${requestId}`)
        .set('Authorization', `Bearer ${recipientToken}`);

      expect(getRes.body.data.request.status).toBe('DELIVERED');
    });
  });

  describe('Step 5: Post-Handover Feedback', () => {
    it('fails when rating is outside 1..5 range', async () => {
      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/feedback`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({ rating: 6 });

      expect(res.status).toBe(400);
    });

    it('submits 5-star feedback successfully', async () => {
      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/feedback`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({
          rating: 5,
          comment: 'Excellent food quality and seamless handover. Served 45 beneficiaries.',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.feedback.rating).toBe(5);
    });

    it('prevents duplicate feedback from same author (409 CONFLICT)', async () => {
      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/feedback`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({ rating: 4 });

      expect(res.status).toBe(409);
    });
  });

  describe('Step 6: State Machine Violations & Failure Handling', () => {
    it('rejects illegal status transition (e.g. DELIVERED -> ACCEPTED with 409 ILLEGAL_TRANSITION)', async () => {
      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/accept`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({});

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ILLEGAL_TRANSITION');
    });

    it('requires mandatory reason when reporting failure', async () => {
      // Create a fresh listing to test failure
      const now = new Date();
      const listing2Res = await request(app)
        .post('/api/v1/listings')
        .set('Authorization', `Bearer ${donorToken}`)
        .send({
          title: 'Surplus Rotis and Dal',
          categoryId,
          quantityTotal: 20,
          unit: 'PORTIONS',
          isVegetarian: true,
          storageCondition: 'HOT_HELD',
          preparedAt: new Date(now.getTime() - 60 * 60 * 1000).toISOString(),
          pickupDeadline: new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString(),
          pickupAddressLine: '45 Station Road',
          pickupArea: 'Sindhi Camp',
          latitude: 26.9201,
          longitude: 75.8005,
          safetyDeclared: true,
        });

      const listing2Id = listing2Res.body.data?.listing?.id || listing2Res.body.data?.id;
      await request(app)
        .post(`/api/v1/listings/${listing2Id}/publish`)
        .set('Authorization', `Bearer ${donorToken}`);

      const req2Res = await request(app)
        .post(`/api/v1/listings/${listing2Id}/requests`)
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({
          quantity: 10,
          recipientAckInspection: true,
        });

      const req2Id = req2Res.body.data.request.id;

      // Fail without reason
      const failWithoutReason = await request(app)
        .post(`/api/v1/requests/${req2Id}/failed`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({});

      expect(failWithoutReason.status).toBe(400);

      // Fail with reason
      const failWithReason = await request(app)
        .post(`/api/v1/requests/${req2Id}/failed`)
        .set('Authorization', `Bearer ${donorToken}`)
        .send({ reason: 'Vehicle breakdown, could not reach facility' });

      expect(failWithReason.status).toBe(200);
      expect(failWithReason.body.data.request.status).toBe('FAILED');
    });
  });
});
