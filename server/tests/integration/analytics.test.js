import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import prisma from '../../src/db/prisma.js';

describe('Honest Impact Analytics Integration Tests (Phase 9)', () => {
  const ts = Date.now();
  const donorEmail = `donor_ana_${ts}@test.local`;
  const recipEmail = `recip_ana_${ts}@test.local`;
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@foodbridge.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminSecurePass123!';
  const defaultPassword = 'Password123!';

  let adminToken = '';
  let donorToken = '';
  let recipToken = '';
  let donorOrgId = '';
  let recipOrgId = '';
  let donorUserId = '';
  let recipUserId = '';
  let listingIdPortions = '';
  let listingIdKg = '';
  let deliveredRequestId = '';
  let failedRequestId = '';

  beforeAll(async () => {
    // 1. Admin login
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: adminPassword });
    adminToken = adminRes.body.data.accessToken;

    // 2. Register Donor Org
    const donorRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: donorEmail,
        password: defaultPassword,
        fullName: 'Analytics Donor Lead',
        role: 'DONOR',
        organisation: {
          name: `Analytics Donor Org ${ts}`,
          type: 'RESTAURANT',
          addressLine: '30 MI Road',
          area: 'C Scheme',
          latitude: 26.915,
          longitude: 75.805,
          contactPhone: '9829033333',
        },
      });
    donorToken = donorRes.body.data.accessToken;
    donorUserId = donorRes.body.data.user.id;
    donorOrgId = donorRes.body.data.organisation.id;

    // 3. Register Recipient Org
    const recipRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: recipEmail,
        password: defaultPassword,
        fullName: 'Analytics Recipient Lead',
        role: 'RECIPIENT',
        organisation: {
          name: `Analytics Recip Org ${ts}`,
          type: 'SHELTER',
          addressLine: '45 JLN Marg',
          area: 'Malviya Nagar',
          latitude: 26.855,
          longitude: 75.815,
          contactPhone: '9829044444',
        },
      });
    recipToken = recipRes.body.data.accessToken;
    recipUserId = recipRes.body.data.user.id;
    recipOrgId = recipRes.body.data.organisation.id;

    // Verify both orgs
    await prisma.organisation.updateMany({
      where: { id: { in: [donorOrgId, recipOrgId] } },
      data: { verificationStatus: 'VERIFIED' },
    });

    // Configure recipient capacities
    await request(app)
      .put('/api/v1/recipients/me/capacities')
      .set('Authorization', `Bearer ${recipToken}`)
      .send({
        capacities: [
          { unit: 'PORTIONS', maxPerDay: 200 },
          { unit: 'KG', maxPerDay: 200 },
        ],
      });

    const cat = await prisma.foodCategory.findFirst();

    // 4. Create Listing 1: 50 PORTIONS
    const listRes1 = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        title: 'Fresh Biryani Portions',
        description: 'Cooked vegetable biryani portions',
        categoryId: cat.id,
        quantityTotal: 50,
        unit: 'PORTIONS',
        isPerishable: true,
        isVegetarian: true,
        storageCondition: 'HOT_HELD',
        preparedAt: new Date(Date.now() - 3600000).toISOString(),
        expiresAt: new Date(Date.now() + 14400000).toISOString(),
        pickupDeadline: new Date(Date.now() + 7200000).toISOString(),
        transportRequirements: ['Insulated containers'],
        pickupArea: 'C Scheme',
        pickupAddressLine: '30 MI Road, Jaipur',
        latitude: 26.915,
        longitude: 75.805,
        safetyDeclared: true,
      });
    listingIdPortions = listRes1.body.data.listing.id;

    // Publish Listing 1
    await request(app)
      .post(`/api/v1/listings/${listingIdPortions}/publish`)
      .set('Authorization', `Bearer ${donorToken}`);

    // 5. Create Listing 2: 25 KG (distinct unit)
    const listRes2 = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        title: 'Raw Vegetables Surplus',
        description: 'Fresh farm carrots and potatoes',
        categoryId: cat.id,
        quantityTotal: 25,
        unit: 'KG',
        isPerishable: false,
        isVegetarian: true,
        storageCondition: 'ROOM_TEMP',
        preparedAt: new Date(Date.now() - 3600000).toISOString(),
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
        pickupDeadline: new Date(Date.now() + 28800000).toISOString(),
        transportRequirements: ['Crates'],
        pickupArea: 'C Scheme',
        pickupAddressLine: '30 MI Road, Jaipur',
        latitude: 26.915,
        longitude: 75.805,
        safetyDeclared: true,
      });
    listingIdKg = listRes2.body.data.listing.id;

    // Publish Listing 2
    await request(app)
      .post(`/api/v1/listings/${listingIdKg}/publish`)
      .set('Authorization', `Bearer ${donorToken}`);

    // 6. Recipient requests 20 PORTIONS from Listing 1 -> Deliver it fully
    const reqRes1 = await request(app)
      .post(`/api/v1/listings/${listingIdPortions}/requests`)
      .set('Authorization', `Bearer ${recipToken}`)
      .send({
        quantity: 20,
        recipientAckInspection: true,
      });
    deliveredRequestId = reqRes1.body.data.request.id;

    // Accept
    await request(app)
      .post(`/api/v1/requests/${deliveredRequestId}/accept`)
      .set('Authorization', `Bearer ${donorToken}`);

    // Schedule Pickup
    await request(app)
      .put(`/api/v1/requests/${deliveredRequestId}/pickup`)
      .set('Authorization', `Bearer ${recipToken}`)
      .send({
        windowStart: new Date(Date.now() + 1800000).toISOString(),
        windowEnd: new Date(Date.now() + 3600000).toISOString(),
        collectorType: 'RECIPIENT_STAFF',
        collectorName: 'Rajesh Driver',
        collectorPhone: '9829099999',
      });

    // Collect
    await request(app)
      .post(`/api/v1/requests/${deliveredRequestId}/collected`)
      .set('Authorization', `Bearer ${donorToken}`);

    // Deliver
    await request(app)
      .post(`/api/v1/requests/${deliveredRequestId}/delivered`)
      .set('Authorization', `Bearer ${recipToken}`)
      .send({
        quantityReceived: 20,
        inspectionAck: true,
        outcomeNote: 'Clean receipt, temperature validated',
      });

    // 7. Recipient requests 10 KG from Listing 2 -> Mark Failed
    const reqRes2 = await request(app)
      .post(`/api/v1/listings/${listingIdKg}/requests`)
      .set('Authorization', `Bearer ${recipToken}`)
      .send({
        quantity: 10,
        recipientAckInspection: true,
      });
    failedRequestId = reqRes2.body.data.request.id;

    await request(app)
      .post(`/api/v1/requests/${failedRequestId}/failed`)
      .set('Authorization', `Bearer ${recipToken}`)
      .send({
        reason: 'Transit container leaked, vegetables rejected at inspection',
      });
  });

  afterAll(async () => {
    try {
      if (deliveredRequestId || failedRequestId) {
        await prisma.collectionRecord.deleteMany({
          where: { requestId: { in: [deliveredRequestId, failedRequestId] } },
        });
        await prisma.pickupSchedule.deleteMany({
          where: { requestId: { in: [deliveredRequestId, failedRequestId] } },
        });
        await prisma.statusHistory.deleteMany({
          where: { requestId: { in: [deliveredRequestId, failedRequestId] } },
        });
        await prisma.donationRequest.deleteMany({
          where: { id: { in: [deliveredRequestId, failedRequestId] } },
        });
      }
      if (listingIdPortions || listingIdKg) {
        await prisma.foodListing.deleteMany({
          where: { id: { in: [listingIdPortions, listingIdKg] } },
        });
      }
      await prisma.verificationRecord.deleteMany({
        where: { orgId: { in: [donorOrgId, recipOrgId] } },
      });
      await prisma.notification.deleteMany({
        where: { userId: { in: [donorUserId, recipUserId] } },
      });
      await prisma.recipientCapacity.deleteMany({
        where: { recipientId: recipOrgId },
      });
      await prisma.recipientCategory.deleteMany({
        where: { recipientId: recipOrgId },
      });
      await prisma.recipientProfile.deleteMany({
        where: { organisationId: recipOrgId },
      });
      await prisma.donorProfile.deleteMany({
        where: { organisationId: donorOrgId },
      });
      await prisma.user.deleteMany({
        where: { id: { in: [donorUserId, recipUserId] } },
      });
      await prisma.organisation.deleteMany({
        where: { id: { in: [donorOrgId, recipOrgId] } },
      });
    } catch (e) {
      console.error('Cleanup error in analytics.test.js:', e);
    }
  });

  describe('Public Platform Analytics', () => {
    it('GET /api/v1/analytics/platform returns strictly partitioned metrics per unit', async () => {
      const res = await request(app).get('/api/v1/analytics/platform');

      expect(res.status).toBe(200);
      const data = res.body.data;
      expect(data.city).toContain('Jaipur');
      expect(data.byUnit).toBeDefined();

      // Check all 4 units exist
      expect(data.byUnit.PORTIONS).toBeDefined();
      expect(data.byUnit.KG).toBeDefined();
      expect(data.byUnit.LITRES).toBeDefined();
      expect(data.byUnit.PACKETS).toBeDefined();

      // Invariant check: PORTIONS must show at least 50 listed, 20 delivered
      expect(data.byUnit.PORTIONS.listed).toBeGreaterThanOrEqual(50);
      expect(data.byUnit.PORTIONS.delivered).toBeGreaterThanOrEqual(20);

      // Invariant check: KG must show at least 25 listed, 10 failed, 0 delivered from failed request
      expect(data.byUnit.KG.listed).toBeGreaterThanOrEqual(25);
      expect(data.byUnit.KG.failed).toBeGreaterThanOrEqual(10);

      // Verify no cross-unit mixing
      expect(data.principles.isolatedUnits).toBe(true);
      expect(data.principles.humanConsumptionOnly).toBe(true);
    });
  });

  describe('Organisation Analytics', () => {
    it('GET /api/v1/analytics/summary requires authentication (401)', async () => {
      const res = await request(app).get('/api/v1/analytics/summary');
      expect(res.status).toBe(401);
    });

    it('GET /api/v1/analytics/summary returns donor-specific isolated metrics', async () => {
      const res = await request(app)
        .get('/api/v1/analytics/summary')
        .set('Authorization', `Bearer ${donorToken}`);

      expect(res.status).toBe(200);
      const data = res.body.data;
      expect(data.role).toBe('DONOR');
      expect(data.byUnit.PORTIONS.listed).toBe(50);
      expect(data.byUnit.PORTIONS.collected).toBe(20);
      expect(data.byUnit.PORTIONS.delivered).toBe(20);

      expect(data.byUnit.KG.listed).toBe(25);
      expect(data.byUnit.KG.failed).toBe(10);
      expect(data.byUnit.KG.delivered).toBe(0); // Failed food excluded from delivered!

      expect(data.operational.deliveredCount).toBeGreaterThanOrEqual(1);
    });

    it('GET /api/v1/analytics/summary returns recipient-specific metrics', async () => {
      const res = await request(app)
        .get('/api/v1/analytics/summary')
        .set('Authorization', `Bearer ${recipToken}`);

      expect(res.status).toBe(200);
      const data = res.body.data;
      expect(data.role).toBe('RECIPIENT');
      // Recipient did not list food
      expect(data.byUnit.PORTIONS.listed).toBe(0);
      // Recipient requested and received 20 PORTIONS
      expect(data.byUnit.PORTIONS.requested).toBe(20);
      expect(data.byUnit.PORTIONS.delivered).toBe(20);
      // Recipient failed 10 KG
      expect(data.byUnit.KG.failed).toBe(10);
    });
  });

  describe('Admin Analytics Endpoint', () => {
    it('GET /api/v1/analytics/admin/summary allows admin access', async () => {
      const res = await request(app)
        .get('/api/v1/analytics/admin/summary')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.operationalVelocity).toBeDefined();
    });

    it('GET /api/v1/analytics/admin/summary blocks non-admin access (403)', async () => {
      const res = await request(app)
        .get('/api/v1/analytics/admin/summary')
        .set('Authorization', `Bearer ${donorToken}`);

      expect(res.status).toBe(403);
    });

    it('GET /api/v1/admin/analytics/summary allows admin access through /api/v1/admin router', async () => {
      const res = await request(app)
        .get('/api/v1/admin/analytics/summary')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.operationalVelocity.participation).toBeDefined();
    });

    it('GET /api/v1/admin/analytics/timeseries returns bucketed time series data', async () => {
      const res = await request(app)
        .get('/api/v1/admin/analytics/timeseries?interval=day')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.interval).toBe('day');
      expect(Array.isArray(res.body.data.timeseries)).toBe(true);
      if (res.body.data.timeseries.length > 0) {
        expect(res.body.data.timeseries[0].unit).toBeDefined();
        expect(res.body.data.timeseries[0].deliveredQuantity).toBeDefined();
      }
    });

    it('GET /api/v1/admin/analytics/timeseries rejects non-admin callers (403)', async () => {
      const res = await request(app)
        .get('/api/v1/admin/analytics/timeseries')
        .set('Authorization', `Bearer ${donorToken}`);

      expect(res.status).toBe(403);
    });
  });
});
