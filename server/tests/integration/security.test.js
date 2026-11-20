import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import prisma from '../../src/db/prisma.js';
import { generateTokens } from '../../src/utils/token.js';

describe('Comprehensive Security Review & RBAC Integration Tests (Step 3D)', () => {
  let donorUser, donorOrg, donorToken;
  let recipientUser, recipientOrg, recipientToken;
  let adminUser, adminToken;
  let listingId, requestId;

  beforeAll(async () => {
    // 1. Create Donor Org & User
    donorOrg = await prisma.organisation.create({
      data: {
        name: `Security Donor Org ${Date.now()}`,
        type: 'CATERER',
        addressLine: 'Secret Suite 404, Tonk Road',
        area: 'C Scheme',
        city: 'Jaipur',
        latitude: 26.9085,
        longitude: 75.8034,
        contactPhone: '9829099901',
        verificationStatus: 'VERIFIED',
        verifiedAt: new Date(),
      },
    });

    donorUser = await prisma.user.create({
      data: {
        email: `sec_donor_${Date.now()}@foodbridge.local`,
        passwordHash: 'dummy_hash',
        fullName: 'Security Donor User',
        role: 'DONOR',
        organisationId: donorOrg.id,
      },
    });
    donorToken = generateTokens(donorUser, donorOrg).accessToken;

    // 2. Create Recipient Org & User
    recipientOrg = await prisma.organisation.create({
      data: {
        name: `Security Recipient Org ${Date.now()}`,
        type: 'SHELTER',
        addressLine: '12 MI Road',
        area: 'C Scheme',
        city: 'Jaipur',
        latitude: 26.912,
        longitude: 75.808,
        contactPhone: '9829099902',
        verificationStatus: 'VERIFIED',
        verifiedAt: new Date(),
        recipientProfile: {
          create: {
            serviceRadiusKm: 10,
            isAcceptingFood: true,
          },
        },
      },
    });

    recipientUser = await prisma.user.create({
      data: {
        email: `sec_recip_${Date.now()}@foodbridge.local`,
        passwordHash: 'dummy_hash',
        fullName: 'Security Recipient User',
        role: 'RECIPIENT',
        organisationId: recipientOrg.id,
      },
    });
    recipientToken = generateTokens(recipientUser, recipientOrg).accessToken;

    // 3. Create Admin User
    adminUser = await prisma.user.create({
      data: {
        email: `sec_admin_${Date.now()}@foodbridge.local`,
        passwordHash: 'dummy_hash',
        fullName: 'Security Admin User',
        role: 'ADMIN',
      },
    });
    adminToken = generateTokens(adminUser).accessToken;

    // 4. Create category & listing for testing
    const cat = await prisma.foodCategory.findFirst({ where: { name: 'Cooked meals' } });
    const listing = await prisma.foodListing.create({
      data: {
        donorOrgId: donorOrg.id,
        createdById: donorUser.id,
        title: 'Security Verification Listing',
        categoryId: cat.id,
        quantityTotal: 20,
        unit: 'PORTIONS',
        isVegetarian: true,
        storageCondition: 'HOT_HELD',
        preparedAt: new Date(),
        pickupDeadline: new Date(Date.now() + 7200000),
        pickupArea: 'C Scheme',
        pickupAddressLine: 'Secret Suite 404, Tonk Road, Jaipur',
        latitude: 26.9085,
        longitude: 75.8034,
        status: 'AVAILABLE',
      },
    });
    listingId = listing.id;

    // 5. Create request for privacy check
    const reqRecord = await prisma.donationRequest.create({
      data: {
        listingId: listing.id,
        recipientOrgId: recipientOrg.id,
        initiatedBy: 'RECIPIENT',
        quantity: 5,
        status: 'REQUESTED',
        recipientAckInspection: true,
      },
    });
    requestId = reqRecord.id;
  });

  afterAll(async () => {
    try {
      if (requestId) {
        await prisma.statusHistory.deleteMany({ where: { requestId } });
        await prisma.donationRequest.deleteMany({ where: { id: requestId } });
      }
      if (listingId) {
        await prisma.match.deleteMany({ where: { listingId } });
        await prisma.foodListing.deleteMany({ where: { id: listingId } });
      }
      await prisma.notification.deleteMany({
        where: { userId: { in: [donorUser.id, recipientUser.id, adminUser.id] } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: [donorUser.id, recipientUser.id, adminUser.id] } },
      });
      await prisma.recipientProfile.deleteMany({
        where: { organisationId: { in: [donorOrg.id, recipientOrg.id] } },
      });
      await prisma.donorProfile.deleteMany({
        where: { organisationId: { in: [donorOrg.id, recipientOrg.id] } },
      });
      await prisma.organisation.deleteMany({
        where: { id: { in: [donorOrg.id, recipientOrg.id] } },
      });
    } catch (e) {
      console.warn('Security test teardown error:', e);
    }
  });

  describe('1. Unauthenticated Access Protection (401)', () => {
    const protectedRoutes = [
      { method: 'get', path: '/api/v1/auth/me' },
      { method: 'patch', path: '/api/v1/users/me' },
      { method: 'get', path: '/api/v1/organisations/me' },
      { method: 'patch', path: '/api/v1/organisations/me' },
      { method: 'put', path: '/api/v1/recipients/me/capacities' },
      { method: 'put', path: '/api/v1/recipients/me/categories' },
      { method: 'patch', path: '/api/v1/recipients/me/settings' },
      { method: 'post', path: '/api/v1/verification' },
      { method: 'get', path: '/api/v1/verification/admin/queue' },
      { method: 'post', path: '/api/v1/listings' },
      { method: 'get', path: '/api/v1/requests' },
      { method: 'get', path: '/api/v1/notifications' },
      { method: 'post', path: '/api/v1/notifications/read-all' },
      { method: 'post', path: '/api/v1/reports' },
      { method: 'get', path: '/api/v1/admin/stats' },
      { method: 'get', path: '/api/v1/admin/users' },
      { method: 'get', path: '/api/v1/admin/organisations' },
      { method: 'get', path: '/api/v1/admin/actions' },
      { method: 'get', path: '/api/v1/admin/analytics/summary' },
      { method: 'get', path: '/api/v1/admin/analytics/timeseries' },
      { method: 'get', path: '/api/v1/analytics/summary' },
    ];

    it.each(protectedRoutes)('$method.toUpperCase() $path returns 401 without auth token', async ({ method, path }) => {
      const res = await request(app)[method](path);
      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
      expect(res.body.error.code).toBe('UNAUTHENTICATED');
    });
  });

  describe('2. Role-Based Access Control (403 for wrong role)', () => {
    it('blocks RECIPIENT from donor-only listing creation (403)', async () => {
      const res = await request(app)
        .post('/api/v1/listings')
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({
          title: 'Illegal recipient listing',
          quantityTotal: 10,
          unit: 'PORTIONS',
        });
      expect(res.status).toBe(403);
    });

    it('blocks DONOR from recipient capacity updates (403)', async () => {
      const res = await request(app)
        .put('/api/v1/recipients/me/capacities')
        .set('Authorization', `Bearer ${donorToken}`)
        .send({
          capacities: [{ unit: 'PORTIONS', maxPerDay: 50 }],
        });
      expect(res.status).toBe(403);
    });

    it('blocks DONOR and RECIPIENT from admin endpoints (403)', async () => {
      const donorAdminRes = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', `Bearer ${donorToken}`);
      expect(donorAdminRes.status).toBe(403);

      const recipAdminRes = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', `Bearer ${recipientToken}`);
      expect(recipAdminRes.status).toBe(403);
    });
  });

  describe('3. Strict Zod Validation & Unknown Fields Rejection', () => {
    it('rejects login payload with unknown/unrecognized properties (400)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin@foodbridge.local',
          password: 'AdminSecurePass123!',
          unexpectedEvilField: 'malicious_input',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects capacity update with unknown properties (400)', async () => {
      const res = await request(app)
        .put('/api/v1/recipients/me/capacities')
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({
          capacities: [{ unit: 'PORTIONS', maxPerDay: 50 }],
          injectedKey: 'attack',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('4. Privacy & Address Obfuscation', () => {
    it('hides exact street address before acceptance', async () => {
      const res = await request(app)
        .get(`/api/v1/requests/${requestId}`)
        .set('Authorization', `Bearer ${recipientToken}`);

      expect(res.status).toBe(200);
      const listing = res.body.data.request.listing;
      expect(listing.pickupArea).toBe('C Scheme');
      expect(listing.pickupAddressLine == null).toBe(true);
    });

    it('releases exact street address after donor acceptance', async () => {
      // Donor accepts
      await request(app)
        .post(`/api/v1/requests/${requestId}/accept`)
        .set('Authorization', `Bearer ${donorToken}`);

      const res = await request(app)
        .get(`/api/v1/requests/${requestId}`)
        .set('Authorization', `Bearer ${recipientToken}`);

      expect(res.status).toBe(200);
      const listing = res.body.data.request.listing;
      expect(listing.pickupAddressLine).toBe('Secret Suite 404, Tonk Road, Jaipur');
    });
  });

  describe('5. Cross-Tenant Data Isolation', () => {
    it('denies third-party organisation from accepting someone else request (403)', async () => {
      // Create a second donor org
      const donorOrg2 = await prisma.organisation.create({
        data: {
          name: `Attacker Donor Org ${Date.now()}`,
          type: 'CATERER',
          addressLine: 'Rival Street 9',
          area: 'C Scheme',
          city: 'Jaipur',
          latitude: 26.9085,
          longitude: 75.8034,
          contactPhone: '9829099999',
          verificationStatus: 'VERIFIED',
        },
      });
      const donorUser2 = await prisma.user.create({
        data: {
          email: `attacker_${Date.now()}@foodbridge.local`,
          passwordHash: 'dummy_hash',
          fullName: 'Attacker User',
          role: 'DONOR',
          organisationId: donorOrg2.id,
        },
      });
      const token2 = generateTokens(donorUser2, donorOrg2).accessToken;

      const res = await request(app)
        .post(`/api/v1/requests/${requestId}/accept`)
        .set('Authorization', `Bearer ${token2}`);

      expect(res.status).toBe(403);

      await prisma.user.delete({ where: { id: donorUser2.id } });
      await prisma.organisation.delete({ where: { id: donorOrg2.id } });
    });
  });

  describe('6. Information Leakage & Error Formatting', () => {
    it('error responses never leak stack traces', async () => {
      const res = await request(app).get('/non-existent-endpoint');
      expect(res.status).toBe(404);
      expect(res.body.stack).toBeUndefined();
      expect(res.body.error.stack).toBeUndefined();
    });
  });
});
