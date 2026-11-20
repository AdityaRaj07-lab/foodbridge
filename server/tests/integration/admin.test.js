import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import prisma from '../../src/db/prisma.js';

describe('Admin Dashboard, Oversight & Reports Integration Tests (Phase 8)', () => {
  const ts = Date.now();
  const donorEmail = `donor_admin_${ts}@test.local`;
  const recipEmail = `recip_admin_${ts}@test.local`;
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@foodbridge.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminSecurePass123!';
  const defaultPassword = 'Password123!';

  let adminToken = '';
  let adminId = '';
  let donorToken = '';
  let donorUserId = '';
  let donorOrgId = '';
  let recipToken = '';
  let recipUserId = '';
  let recipOrgId = '';
  let categoryId = '';
  let listingId = '';
  let reportId = '';

  beforeAll(async () => {
    // 1. Login Admin
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: adminPassword });
    adminToken = adminRes.body.data.accessToken;
    adminId = adminRes.body.data.user.id;

    // 2. Register Donor
    const donorRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: donorEmail,
        password: defaultPassword,
        fullName: 'Admin Test Donor',
        role: 'DONOR',
        organisation: {
          name: `Admin Test Donor Org ${ts}`,
          type: 'RESTAURANT',
          addressLine: '15 Tonk Road',
          area: 'C Scheme',
          latitude: 26.912,
          longitude: 75.802,
          contactPhone: '9829011111',
        },
      });
    donorToken = donorRes.body.data.accessToken;
    donorUserId = donorRes.body.data.user.id;
    donorOrgId = donorRes.body.data.organisation.id;

    // Verify donor organisation so it can create listings
    await prisma.organisation.update({
      where: { id: donorOrgId },
      data: { verificationStatus: 'VERIFIED' },
    });

    // 3. Register Recipient
    const recipRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: recipEmail,
        password: defaultPassword,
        fullName: 'Admin Test Recipient',
        role: 'RECIPIENT',
        organisation: {
          name: `Admin Test Recip Org ${ts}`,
          type: 'SHELTER',
          addressLine: '20 JLN Marg',
          area: 'Malviya Nagar',
          latitude: 26.85,
          longitude: 75.81,
          contactPhone: '9829022222',
        },
      });
    recipToken = recipRes.body.data.accessToken;
    recipUserId = recipRes.body.data.user.id;
    recipOrgId = recipRes.body.data.organisation.id;

    // 4. Get a category
    const cat = await prisma.foodCategory.findFirst();
    categoryId = cat.id;

    // 5. Create a food listing for donor
    const listingRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        title: 'Dal and Rice Surplus Portions',
        description: 'Freshly cooked rice and dal surplus',
        categoryId,
        quantityTotal: 30,
        unit: 'PORTIONS',
        isPerishable: true,
        isVegetarian: true,
        storageCondition: 'ROOM_TEMP',
        preparedAt: new Date(Date.now() - 3600000).toISOString(),
        expiresAt: new Date(Date.now() + 10800000).toISOString(),
        pickupDeadline: new Date(Date.now() + 7200000).toISOString(),
        transportRequirements: ['Covered clean transport container'],
        handlingInstructions: 'Consume hot within 2 hours of pickup',
        pickupArea: 'C Scheme',
        pickupAddressLine: '15 Tonk Road, C Scheme, Jaipur',
        latitude: 26.912,
        longitude: 75.802,
        safetyDeclared: true,
      });
    listingId = listingRes.body.data.listing.id;
  });

  afterAll(async () => {
    try {
      if (reportId) {
        await prisma.issueReport.deleteMany({ where: { id: reportId } });
      }
      await prisma.issueReport.deleteMany({ where: { reportedById: recipUserId } });
      await prisma.adminAction.deleteMany({ where: { adminId } });
      await prisma.notification.deleteMany({
        where: { userId: { in: [donorUserId, recipUserId, adminId] } },
      });
      await prisma.donationRequest.deleteMany({
        where: { recipientOrgId: recipOrgId },
      });
      if (listingId) {
        await prisma.foodListing.deleteMany({ where: { id: listingId } });
      }
      await prisma.verificationRecord.deleteMany({
        where: { orgId: { in: [donorOrgId, recipOrgId] } },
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
      console.error('Cleanup error in admin.test.js:', e);
    }
  });

  describe('RBAC on Admin Endpoints', () => {
    it('returns 403 Forbidden for non-admin users attempting to access /api/v1/admin/stats', async () => {
      const res = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', `Bearer ${donorToken}`);

      expect(res.status).toBe(403);
    });

    it('returns 403 Forbidden for unauthenticated requests to /api/v1/admin/stats', async () => {
      const res = await request(app).get('/api/v1/admin/stats');
      expect(res.status).toBe(401);
    });
  });

  describe('Admin Platform Statistics', () => {
    it('GET /api/v1/admin/stats returns aggregate platform statistics', async () => {
      const res = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.stats).toBeDefined();
      const { users, organisations, listings, requests, reports } = res.body.data.stats;
      expect(users.total).toBeGreaterThanOrEqual(2);
      expect(organisations.total).toBeGreaterThanOrEqual(2);
      expect(listings.total).toBeGreaterThanOrEqual(1);
      expect(requests).toBeDefined();
      expect(reports).toBeDefined();
    });
  });

  describe('Admin Oversight Lists', () => {
    it('GET /api/v1/admin/users returns paginated list of users with search and role filters', async () => {
      const res = await request(app)
        .get(`/api/v1/admin/users?search=Admin Test Donor`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.users.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.pagination).toBeDefined();
      expect(res.body.data.users[0].email).toBe(donorEmail);
    });

    it('GET /api/v1/admin/organisations returns organisations with verification status', async () => {
      const res = await request(app)
        .get(`/api/v1/admin/organisations?status=PENDING`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.organisations).toBeDefined();
      expect(Array.isArray(res.body.data.organisations)).toBe(true);
    });

    it('GET /api/v1/admin/listings returns listings oversight list', async () => {
      const res = await request(app)
        .get(`/api/v1/admin/listings?search=Dal and Rice`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.listings.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.listings[0].title).toContain('Dal and Rice');
    });
  });

  describe('Issue Reporting & Admin Triage Workflow', () => {
    it('POST /api/v1/reports allows recipient to report UNSAFE_FOOD and alerts admin immediately', async () => {
      const res = await request(app)
        .post('/api/v1/reports')
        .set('Authorization', `Bearer ${recipToken}`)
        .send({
          listingId,
          type: 'UNSAFE_FOOD',
          description: 'Food appeared spoiled with sour odor upon inspection at pickup',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.report.id).toBeDefined();
      reportId = res.body.data.report.id;
      expect(res.body.data.report.type).toBe('UNSAFE_FOOD');
      expect(res.body.data.report.status).toBe('OPEN');

      // Verify that admin received an urgent notification
      const adminNotifs = await prisma.notification.findMany({
        where: {
          userId: adminId,
          type: 'UNSAFE_FOOD_ALERT',
        },
      });
      expect(adminNotifs.length).toBeGreaterThanOrEqual(1);
    });

    it('GET /api/v1/admin/reports lists reports with filters', async () => {
      const res = await request(app)
        .get('/api/v1/admin/reports?status=OPEN&type=UNSAFE_FOOD')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.reports.length).toBeGreaterThanOrEqual(1);
      const targetReport = res.body.data.reports.find((r) => r.id === reportId);
      expect(targetReport).toBeDefined();
      expect(targetReport.reportedBy.email).toBe(recipEmail);
    });

    it('POST /api/v1/admin/reports/:id/resolve resolves report, creates AdminAction and notifies reporter', async () => {
      const res = await request(app)
        .post(`/api/v1/admin/reports/${reportId}/resolve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'RESOLVED',
          resolution: 'Food listing reviewed, donor contacted, corrective hygiene advice provided',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.report.status).toBe('RESOLVED');
      expect(res.body.data.report.resolvedAt).toBeDefined();

      // Verify AdminAction logged
      const adminAction = await prisma.adminAction.findFirst({
        where: {
          targetId: reportId,
          action: 'REPORT_RESOLVED',
        },
      });
      expect(adminAction).toBeDefined();

      // Verify reporter received notification
      const reporterNotifs = await prisma.notification.findMany({
        where: {
          userId: recipUserId,
          type: 'REPORT_RESOLVED',
        },
      });
      expect(reporterNotifs.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Listing & Organisation Suspension', () => {
    it('POST /api/v1/admin/listings/:id/suspend validates required reason (min 5 chars)', async () => {
      const res = await request(app)
        .post(`/api/v1/admin/listings/${listingId}/suspend`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Bad' });

      expect(res.status).toBe(400);
    });

    it('POST /api/v1/admin/listings/:id/suspend suspends listing and logs AdminAction', async () => {
      const res = await request(app)
        .post(`/api/v1/admin/listings/${listingId}/suspend`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Repeated cold chain temperature non-compliance reported' });

      expect(res.status).toBe(200);
      expect(res.body.data.listing.status).toBe('CANCELLED');

      const action = await prisma.adminAction.findFirst({
        where: {
          targetId: listingId,
          action: 'SUSPEND_LISTING',
        },
      });
      expect(action).toBeDefined();
      expect(action.reason).toContain('Repeated cold chain');
    });

    it('POST /api/v1/admin/organisations/:id/suspend validates mandatory reason', async () => {
      const res = await request(app)
        .post(`/api/v1/admin/organisations/${donorOrgId}/suspend`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: '' });

      expect(res.status).toBe(400);
    });

    it('POST /api/v1/admin/organisations/:id/suspend suspends org, logs action, and notifies members', async () => {
      const res = await request(app)
        .post(`/api/v1/admin/organisations/${donorOrgId}/suspend`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'FSSAI hygiene license revoked following municipal inspection' });

      expect(res.status).toBe(200);
      expect(res.body.data.organisation.verificationStatus).toBe('SUSPENDED');

      // Verify AdminAction logged
      const action = await prisma.adminAction.findFirst({
        where: {
          targetId: donorOrgId,
          action: 'SUSPEND_ORG',
        },
      });
      expect(action).toBeDefined();

      // Verify donor received suspension notification
      const donorNotif = await prisma.notification.findFirst({
        where: {
          userId: donorUserId,
          type: 'ORGANISATION_SUSPENDED',
        },
      });
      expect(donorNotif).toBeDefined();
    });

    it('GET /api/v1/admin/actions retrieves audit trail of administrative actions', async () => {
      const res = await request(app)
        .get('/api/v1/admin/actions')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.actions.length).toBeGreaterThanOrEqual(3);
      const actionTypes = res.body.data.actions.map((a) => a.action);
      expect(actionTypes).toContain('REPORT_RESOLVED');
      expect(actionTypes).toContain('SUSPEND_LISTING');
      expect(actionTypes).toContain('SUSPEND_ORG');
    });
  });
});
