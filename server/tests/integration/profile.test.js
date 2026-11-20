import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import prisma from '../../src/db/prisma.js';

describe('Profile, Recipient Settings & Verification Integration Tests', () => {
  const donorEmail = `donor_prof_${Date.now()}@test.local`;
  const recipientEmail = `recip_prof_${Date.now()}@test.local`;
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@foodbridge.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminSecurePass123!';
  const defaultPassword = 'Password123!';

  let donorToken = '';
  let recipientToken = '';
  let adminToken = '';
  let donorOrgId = '';
  let recipientOrgId = '';
  let categoryId = '';
  let verificationRecordId = '';

  beforeAll(async () => {
    // 1. Login Admin
    const adminLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: adminPassword });
    adminToken = adminLoginRes.body.data.accessToken;

    // 2. Register Donor
    const donorRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: donorEmail,
        password: defaultPassword,
        fullName: 'Donor Profile Admin',
        role: 'DONOR',
        organisation: {
          name: 'Jaipur Heritage Hotel',
          type: 'HOTEL',
          addressLine: 'MI Road',
          area: 'C-Scheme',
          latitude: 26.9055,
          longitude: 75.8030,
          contactPhone: '9876543201',
        },
      });
    donorToken = donorRes.body.data.accessToken;
    donorOrgId = donorRes.body.data.organisation.id;

    // 3. Register Recipient
    const recipRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: recipientEmail,
        password: defaultPassword,
        fullName: 'Recipient Coordinator',
        role: 'RECIPIENT',
        organisation: {
          name: 'Jaipur Shelter Trust',
          type: 'SHELTER',
          addressLine: 'Sector 3',
          area: 'Malviya Nagar',
          latitude: 26.8535,
          longitude: 75.8100,
          contactPhone: '9876543202',
        },
      });
    recipientToken = recipRes.body.data.accessToken;
    recipientOrgId = recipRes.body.data.organisation.id;

    // 4. Fetch a Category
    const catRes = await request(app).get('/api/v1/categories');
    expect(catRes.body.data.categories.length).toBeGreaterThan(0);
    categoryId = catRes.body.data.categories[0].id;
  });

  afterAll(async () => {
    try {
      // Clean up test records
      if (donorOrgId) {
        await prisma.adminAction.deleteMany({ where: { targetId: donorOrgId } });
        await prisma.notification.deleteMany({ where: { user: { email: donorEmail } } });
        await prisma.verificationRecord.deleteMany({ where: { orgId: donorOrgId } });
        await prisma.donorProfile.deleteMany({ where: { organisationId: donorOrgId } });
        await prisma.user.deleteMany({ where: { organisationId: donorOrgId } });
        await prisma.organisation.delete({ where: { id: donorOrgId } });
      }
      if (recipientOrgId) {
        await prisma.recipientCapacity.deleteMany({ where: { recipientId: recipientOrgId } });
        await prisma.recipientCategory.deleteMany({ where: { recipientId: recipientOrgId } });
        await prisma.verificationRecord.deleteMany({ where: { orgId: recipientOrgId } });
        await prisma.recipientProfile.deleteMany({ where: { organisationId: recipientOrgId } });
        await prisma.user.deleteMany({ where: { organisationId: recipientOrgId } });
        await prisma.organisation.delete({ where: { id: recipientOrgId } });
      }
    } catch (e) {
      // ignore
    }
  });

  it('GET /api/v1/organisations/me returns caller organisation with profile', async () => {
    const res = await request(app)
      .get('/api/v1/organisations/me')
      .set('Authorization', `Bearer ${donorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.organisation.name).toBe('Jaipur Heritage Hotel');
    expect(res.body.data.organisation.donorProfile).toBeDefined();
    expect(res.body.data.organisation.verificationStatus).toBe('PENDING');
  });

  it('PATCH /api/v1/organisations/me updates organisation details', async () => {
    const res = await request(app)
      .patch('/api/v1/organisations/me')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        description: 'Luxury hotel providing banquet surplus',
        typicalSurplus: 'Buffet meals after 10 PM',
        pickupHours: '22:00 - 23:30',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.organisation.description).toBe('Luxury hotel providing banquet surplus');
    expect(res.body.data.organisation.donorProfile.typicalSurplus).toBe('Buffet meals after 10 PM');
  });

  it('PATCH /api/v1/users/me updates coordinator name and phone', async () => {
    const res = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        fullName: 'Executive Chef Vikram',
        phone: '9876543999',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.user.fullName).toBe('Executive Chef Vikram');
    expect(res.body.data.user.phone).toBe('9876543999');
  });

  it('PUT /api/v1/recipients/me/capacities sets per-unit daily capacity', async () => {
    const res = await request(app)
      .put('/api/v1/recipients/me/capacities')
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({
        capacities: [
          { unit: 'PORTIONS', maxPerDay: 50 },
          { unit: 'KG', maxPerDay: 25 },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.capacities.length).toBe(2);
    const portions = res.body.data.capacities.find((c) => c.unit === 'PORTIONS');
    expect(Number(portions.maxPerDay)).toBe(50);
  });

  it('PUT /api/v1/recipients/me/categories sets preferred/accepted categories', async () => {
    const res = await request(app)
      .put('/api/v1/recipients/me/categories')
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({
        categories: [
          { categoryId, preferred: true },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.categories.length).toBe(1);
    expect(res.body.data.categories[0].categoryId).toBe(categoryId);
    expect(res.body.data.categories[0].preferred).toBe(true);
  });

  it('PATCH /api/v1/recipients/me/settings updates radius and operating hours', async () => {
    const res = await request(app)
      .patch('/api/v1/recipients/me/settings')
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({
        serviceRadiusKm: 12.5,
        availableFrom: '08:00',
        availableTo: '21:00',
        isAcceptingFood: true,
        beneficiariesNote: 'Serving 80 elderly residents and homeless youth',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.recipientProfile.serviceRadiusKm).toBe(12.5);
    expect(res.body.data.recipientProfile.availableFrom).toBe('08:00');
    expect(res.body.data.recipientProfile.availableTo).toBe('21:00');
  });

  it('PATCH /api/v1/categories/admin/:id allows admin to update maxHoldingHours', async () => {
    const res = await request(app)
      .patch(`/api/v1/categories/admin/${categoryId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        maxHoldingHours: 4.5,
        requiresColdChain: false,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.category.maxHoldingHours).toBe(4.5);

    // Non-admin is rejected with 403
    const forbiddenRes = await request(app)
      .patch(`/api/v1/categories/admin/${categoryId}`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ maxHoldingHours: 3.0 });
    expect(forbiddenRes.status).toBe(403);
  });

  it('POST /api/v1/verification submits documents for admin review', async () => {
    const res = await request(app)
      .post('/api/v1/verification')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        registrationNumber: 'HOTEL-RAJ-9988',
        fssaiNumber: '12214012000001',
        documentUrl: 'https://example.org/docs/fssai.pdf',
        notes: 'Annual commercial food safety certificate verified by Rajasthan Govt',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.record.status).toBe('PENDING');
    verificationRecordId = res.body.data.record.id;
  });

  it('GET /api/v1/verification/admin/queue allows admin to view queue', async () => {
    const res = await request(app)
      .get('/api/v1/verification/admin/queue?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.queue)).toBe(true);
    const item = res.body.data.queue.find((q) => q.id === verificationRecordId);
    expect(item).toBeDefined();
    expect(item.org.name).toBe('Jaipur Heritage Hotel');
  });

  it('POST /api/v1/verification/admin/:id/decision allows admin to VERIFY organisation', async () => {
    const res = await request(app)
      .post(`/api/v1/verification/admin/${verificationRecordId}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        decision: 'VERIFIED',
        note: 'FSSAI licence number and hotel registration verified on portal',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.record.status).toBe('VERIFIED');
    expect(res.body.data.organisation.verificationStatus).toBe('VERIFIED');

    // Verify user received an in-app notification
    const notifications = await prisma.notification.findMany({
      where: { user: { email: donorEmail } },
    });
    expect(notifications.length).toBeGreaterThan(0);
    expect(notifications[0].type).toBe('VERIFICATION_DECISION');

    // Verify AdminAction was recorded
    const adminActions = await prisma.adminAction.findMany({
      where: { targetId: donorOrgId },
    });
    expect(adminActions.length).toBeGreaterThan(0);
    expect(adminActions[0].action).toBe('VERIFICATION_VERIFIED');
  });
});
