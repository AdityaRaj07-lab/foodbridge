import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import prisma from '../../src/db/prisma.js';

describe('Auth Module Integration Tests', () => {
  const testDonorEmail = `donor_${Date.now()}@test.local`;
  const testPassword = 'Password123!';
  let donorAccessToken = '';
  let refreshTokenCookie = '';

  afterAll(async () => {
    // Clean up created test data
    try {
      const user = await prisma.user.findUnique({ where: { email: testDonorEmail } });
      if (user) {
        await prisma.verificationRecord.deleteMany({ where: { orgId: user.organisationId } });
        await prisma.donorProfile.deleteMany({ where: { organisationId: user.organisationId } });
        await prisma.user.deleteMany({ where: { organisationId: user.organisationId } });
        await prisma.organisation.delete({ where: { id: user.organisationId } });
      }
    } catch (e) {
      // ignore
    }
  });

  it('POST /api/v1/auth/register fails with weak password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'weak@test.local',
        password: 'weak',
        fullName: 'Weak Password User',
        role: 'DONOR',
        organisation: {
          name: 'Weak Org',
          type: 'RESTAURANT',
          addressLine: '123 Test St',
          area: 'Malviya Nagar',
          city: 'Jaipur',
          latitude: 26.8535,
          longitude: 75.8100,
          contactPhone: '9876543210',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toBeDefined();
  });

  it('POST /api/v1/auth/register successfully registers a DONOR organisation', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: testDonorEmail,
        password: testPassword,
        fullName: 'Chef Jaipur',
        phone: '9876543210',
        role: 'DONOR',
        organisation: {
          name: 'Jaipur Spice Kitchen',
          type: 'RESTAURANT',
          addressLine: '12 JLN Marg',
          area: 'Malviya Nagar',
          city: 'Jaipur',
          latitude: 26.8535,
          longitude: 75.8100,
          contactPhone: '9876543210',
          registrationNumber: 'REG-12345',
          fssaiNumber: 'FSSAI-987654321',
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe(testDonorEmail);
    expect(res.body.data.user.role).toBe('DONOR');
    expect(res.body.data.organisation.verificationStatus).toBe('PENDING');
    expect(res.body.data.accessToken).toBeDefined();

    // Check refresh cookie
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const hasRefreshCookie = cookies.some((c) => c.includes('foodbridge_refresh'));
    expect(hasRefreshCookie).toBe(true);
  });

  it('POST /api/v1/auth/register fails on duplicate email (409 Conflict)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: testDonorEmail,
        password: testPassword,
        fullName: 'Another Chef',
        role: 'DONOR',
        organisation: {
          name: 'Another Org',
          type: 'CAFE',
          addressLine: '45 C-Scheme',
          area: 'C-Scheme',
          city: 'Jaipur',
          latitude: 26.9055,
          longitude: 75.8030,
          contactPhone: '9876543211',
        },
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
    expect(res.body.error.message).toContain('already exists');
  });

  it('POST /api/v1/auth/login fails with invalid password (401)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: testDonorEmail,
        password: 'WrongPassword!',
      });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('POST /api/v1/auth/login succeeds with valid credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: testDonorEmail,
        password: testPassword,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.email).toBe(testDonorEmail);

    donorAccessToken = res.body.data.accessToken;
    const cookies = res.headers['set-cookie'];
    refreshTokenCookie = cookies.find((c) => c.startsWith('foodbridge_refresh'));
    expect(refreshTokenCookie).toBeDefined();
  });

  it('GET /api/v1/auth/me returns 401 without Bearer token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('GET /api/v1/auth/me returns current user and organisation with valid Bearer token', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${donorAccessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(testDonorEmail);
    expect(res.body.data.organisation).toBeDefined();
    expect(res.body.data.organisation.name).toBe('Jaipur Spice Kitchen');
    expect(res.body.data.user.passwordHash).toBeUndefined(); // Ensure no password hash is returned
  });

  it('POST /api/v1/auth/refresh returns a new access token when valid cookie provided', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshTokenCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.email).toBe(testDonorEmail);
  });

  it('POST /api/v1/auth/logout clears refresh token cookie', async () => {
    const res = await request(app).post('/api/v1/auth/logout');
    expect(res.status).toBe(200);
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const isCleared = cookies.some((c) => c.includes('foodbridge_refresh=;') || c.includes('Expires=Thu, 01 Jan 1970'));
    expect(isCleared).toBe(true);
  });
});
