import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import prisma from '../../src/db/prisma.js';

describe('In-App Notifications Integration Tests (Phase 7)', () => {
  const ts = Date.now();
  const user1Email = `notif_user1_${ts}@test.local`;
  const user2Email = `notif_user2_${ts}@test.local`;
  const defaultPassword = 'Password123!';

  let user1Token = '';
  let user2Token = '';
  let user1Id = '';
  let user2Id = '';
  let notifId1 = '';
  let notifId2 = '';

  beforeAll(async () => {
    // 1. Register User 1
    const res1 = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: user1Email,
        password: defaultPassword,
        fullName: 'Notification Receiver 1',
        role: 'RECIPIENT',
        organisation: {
          name: 'Notif Org 1',
          type: 'SHELTER',
          addressLine: '12 MI Road',
          area: 'C Scheme',
          latitude: 26.91,
          longitude: 75.8,
          contactPhone: '9829012399',
        },
      });
    user1Token = res1.body.data.accessToken;
    user1Id = res1.body.data.user.id;

    // 2. Register User 2
    const res2 = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: user2Email,
        password: defaultPassword,
        fullName: 'Notification Receiver 2',
        role: 'DONOR',
        organisation: {
          name: 'Notif Org 2',
          type: 'RESTAURANT',
          addressLine: '14 MI Road',
          area: 'C Scheme',
          latitude: 26.911,
          longitude: 75.801,
          contactPhone: '9829012398',
        },
      });
    user2Token = res2.body.data.accessToken;
    user2Id = res2.body.data.user.id;

    // 3. Create sample notifications for User 1
    const n1 = await prisma.notification.create({
      data: {
        userId: user1Id,
        type: 'DONATION_OFFER',
        title: 'New Surplus Allocation Offer',
        body: 'You received an offer of 20 PORTIONS from Haveli Kitchen.',
        linkPath: '/requests/req-sample-1',
      },
    });
    notifId1 = n1.id;

    const n2 = await prisma.notification.create({
      data: {
        userId: user1Id,
        type: 'ORGANISATION_VERIFIED',
        title: 'Organisation Verified',
        body: 'Your shelter has been verified by the administrator.',
        linkPath: '/profile',
      },
    });
    notifId2 = n2.id;
  });

  afterAll(async () => {
    await prisma.notification.deleteMany({
      where: { userId: { in: [user1Id, user2Id] } },
    });
  });

  describe('GET /api/v1/notifications', () => {
    it('fails without authorization token (401)', async () => {
      const res = await request(app).get('/api/v1/notifications');
      expect(res.status).toBe(401);
    });

    it('returns notifications list and unreadCount for authenticated user', async () => {
      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('notifications');
      expect(res.body.data.notifications.length).toBeGreaterThanOrEqual(2);
      expect(res.body.data.unreadCount).toBeGreaterThanOrEqual(2);
      expect(res.body.data).toHaveProperty('pagination');
    });

    it('returns empty list for a user without notifications', async () => {
      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.notifications).toHaveLength(0);
      expect(res.body.data.unreadCount).toBe(0);
    });
  });

  describe('POST /api/v1/notifications/:id/read', () => {
    it('prevents marking another users notification as read (404)', async () => {
      const res = await request(app)
        .post(`/api/v1/notifications/${notifId1}/read`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(404);
    });

    it('marks a single notification as read and sets readAt timestamp', async () => {
      const res = await request(app)
        .post(`/api/v1/notifications/${notifId1}/read`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.notification.readAt).toBeDefined();

      // Verify unreadCount decreased by 1
      const listRes = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(listRes.body.data.unreadCount).toBe(1);
    });
  });

  describe('POST /api/v1/notifications/read-all', () => {
    it('marks all remaining notifications as read', async () => {
      const res = await request(app)
        .post('/api/v1/notifications/read-all')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.count).toBeGreaterThanOrEqual(1);

      // Verify unreadCount is now 0
      const listRes = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(listRes.body.data.unreadCount).toBe(0);
    });

    it('filters properly with unreadOnly=true query param', async () => {
      const res = await request(app)
        .get('/api/v1/notifications?unreadOnly=true')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.notifications).toHaveLength(0);
    });
  });
});
