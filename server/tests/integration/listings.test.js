import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import prisma from '../../src/db/prisma.js';

describe('Food Listing Management & Privacy Integration Tests', () => {
  const verifiedDonorEmail = `ver_donor_${Date.now()}@test.local`;
  const unverifiedDonorEmail = `unver_donor_${Date.now()}@test.local`;
  const defaultPassword = 'Password123!';

  let verifiedDonorToken = '';
  let unverifiedDonorToken = '';
  let verifiedDonorOrgId = '';
  let unverifiedDonorOrgId = '';
  let categoryId = '';
  let createdListingId = '';

  beforeAll(async () => {
    // 1. Fetch category
    const cat = await prisma.foodCategory.findFirst();
    categoryId = cat.id;

    // 2. Register Verified Donor
    const verRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: verifiedDonorEmail,
        password: defaultPassword,
        fullName: 'Verified Chef',
        role: 'DONOR',
        organisation: {
          name: 'Verified Royal Caterers',
          type: 'CATERER',
          addressLine: '100 Tonk Road',
          area: 'Malviya Nagar',
          latitude: 26.85354,
          longitude: 75.81002,
          contactPhone: '9876543100',
        },
      });
    verifiedDonorToken = verRes.body.data.accessToken;
    verifiedDonorOrgId = verRes.body.data.organisation.id;

    // Manually mark org as VERIFIED
    await prisma.organisation.update({
      where: { id: verifiedDonorOrgId },
      data: { verificationStatus: 'VERIFIED', verifiedAt: new Date() },
    });

    // 3. Register Unverified Donor
    const unverRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: unverifiedDonorEmail,
        password: defaultPassword,
        fullName: 'Unverified Chef',
        role: 'DONOR',
        organisation: {
          name: 'Unverified Cafe',
          type: 'CAFE',
          addressLine: '50 Vaishali Nagar',
          area: 'Vaishali Nagar',
          latitude: 26.9120,
          longitude: 75.7430,
          contactPhone: '9876543200',
        },
      });
    unverifiedDonorToken = unverRes.body.data.accessToken;
    unverifiedDonorOrgId = unverRes.body.data.organisation.id;
  });

  afterAll(async () => {
    try {
      if (createdListingId) {
        await prisma.foodListing.deleteMany({ where: { id: createdListingId } });
      }
      if (verifiedDonorOrgId) {
        await prisma.verificationRecord.deleteMany({ where: { orgId: verifiedDonorOrgId } });
        await prisma.donorProfile.deleteMany({ where: { organisationId: verifiedDonorOrgId } });
        await prisma.user.deleteMany({ where: { organisationId: verifiedDonorOrgId } });
        await prisma.organisation.delete({ where: { id: verifiedDonorOrgId } });
      }
      if (unverifiedDonorOrgId) {
        await prisma.verificationRecord.deleteMany({ where: { orgId: unverifiedDonorOrgId } });
        await prisma.donorProfile.deleteMany({ where: { organisationId: unverifiedDonorOrgId } });
        await prisma.user.deleteMany({ where: { organisationId: unverifiedDonorOrgId } });
        await prisma.organisation.delete({ where: { id: unverifiedDonorOrgId } });
      }
    } catch (e) {
      // ignore
    }
  });

  it('Unverified donor cannot create a listing (403 Forbidden)', async () => {
    const preparedAt = new Date().toISOString();
    const pickupDeadline = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${unverifiedDonorToken}`)
      .send({
        title: 'Dal Makhani & Naan (DEMO)',
        categoryId,
        quantityTotal: 30,
        unit: 'PORTIONS',
        isVegetarian: true,
        storageCondition: 'HOT_HELD',
        preparedAt,
        pickupDeadline,
        pickupAddressLine: '50 Vaishali Nagar, Gate 1',
        pickupArea: 'Vaishali Nagar',
        latitude: 26.9120,
        longitude: 75.7430,
        safetyDeclared: true,
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(res.body.error.message).toContain('Only verified organisations');
  });

  it('Listing creation fails without mandatory safety declaration (400)', async () => {
    const preparedAt = new Date().toISOString();
    const pickupDeadline = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${verifiedDonorToken}`)
      .send({
        title: 'Mixed Vegetable Biryani (DEMO)',
        categoryId,
        quantityTotal: 40,
        unit: 'PORTIONS',
        isVegetarian: true,
        storageCondition: 'HOT_HELD',
        preparedAt,
        pickupDeadline,
        pickupAddressLine: '100 Tonk Road',
        pickupArea: 'Malviya Nagar',
        latitude: 26.8535,
        longitude: 75.8100,
        safetyDeclared: false, // Omitted or false
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.some((d) => d.path === 'safetyDeclared')).toBe(true);
  });

  it('Listing creation fails if pickup deadline is before preparation time (400)', async () => {
    const now = Date.now();
    const preparedAt = new Date(now + 2 * 60 * 60 * 1000).toISOString(); // prepared in future
    const pickupDeadline = new Date(now + 1 * 60 * 60 * 1000).toISOString(); // deadline before prepared

    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${verifiedDonorToken}`)
      .send({
        title: 'Subji & Rotis',
        categoryId,
        quantityTotal: 25,
        unit: 'PORTIONS',
        isVegetarian: true,
        storageCondition: 'HOT_HELD',
        preparedAt,
        pickupDeadline,
        pickupAddressLine: '100 Tonk Road',
        pickupArea: 'Malviya Nagar',
        latitude: 26.8535,
        longitude: 75.8100,
        safetyDeclared: true,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('Verified donor creates and publishes a surplus listing successfully (201)', async () => {
    const preparedAt = new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString();
    const pickupDeadline = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${verifiedDonorToken}`)
      .send({
        title: 'Fresh Dal, Sabzi & Rice (DEMO)',
        description: 'Excess lunch buffet prepared in commercial kitchen',
        categoryId,
        quantityTotal: 40,
        unit: 'PORTIONS',
        isVegetarian: true,
        allergenNotes: 'Contains dairy (ghee)',
        storageCondition: 'HOT_HELD',
        packagingNotes: 'Sealed stainless steel thermal pots',
        preparedAt,
        pickupDeadline,
        pickupInstructions: 'Enter from rear delivery gate, contact Chef Vikram',
        pickupAddressLine: '100 Tonk Road, Ground Floor, Gate B',
        pickupArea: 'Malviya Nagar',
        latitude: 26.85354,
        longitude: 75.81002,
        safetyDeclared: true,
        isDemo: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.listing).toBeDefined();
    expect(res.body.data.listing.title).toBe('Fresh Dal, Sabzi & Rice (DEMO)');
    expect(res.body.data.listing.status).toBe('AVAILABLE');
    expect(res.body.data.listing.safetyDeclaredAt).toBeDefined();
    expect(res.body.data.listing.quantityTotal).toBe(40);

    createdListingId = res.body.data.listing.id;
  });

  it('Privacy Policy: Public / Unaccepted view returns approximate location only (~1 km)', async () => {
    const res = await request(app).get(`/api/v1/listings/${createdListingId}`);

    expect(res.status).toBe(200);
    const listing = res.body.data.listing;

    // Approximate location verification:
    // Exact street address line must be null
    expect(listing.pickupAddressLine).toBeNull();
    expect(listing.isApproximateLocation).toBe(true);

    // Latitude and longitude must be rounded to 2 decimal places (26.85 and 75.81)
    expect(listing.latitude).toBe(26.85);
    expect(listing.longitude).toBe(75.81);

    // Area name is retained for context
    expect(listing.pickupArea).toBe('Malviya Nagar');

    // Donor contact phone must be redacted
    expect(listing.donorOrg.contactPhone).toBeNull();
    expect(listing.donorOrg.addressLine).toBeNull();
  });

  it('Privacy Policy: Donor owner receives exact location and contact details', async () => {
    const res = await request(app)
      .get(`/api/v1/listings/${createdListingId}`)
      .set('Authorization', `Bearer ${verifiedDonorToken}`);

    expect(res.status).toBe(200);
    const listing = res.body.data.listing;

    // Donor owner sees exact address line and exact coordinates
    expect(listing.pickupAddressLine).toBe('100 Tonk Road, Ground Floor, Gate B');
    expect(listing.isApproximateLocation).toBe(false);
    expect(listing.latitude).toBeCloseTo(26.85354, 4);
    expect(listing.longitude).toBeCloseTo(75.81002, 4);
    expect(listing.donorOrg.contactPhone).toBe('9876543100');
  });

  it('GET /api/v1/listings filters by unit and category with pagination', async () => {
    const res = await request(app)
      .get(`/api/v1/listings?unit=PORTIONS&categoryId=${categoryId}&page=1&limit=10`);

    expect(res.status).toBe(200);
    expect(res.body.data.listings).toBeDefined();
    expect(Array.isArray(res.body.data.listings)).toBe(true);
    expect(res.body.data.pagination.total).toBeGreaterThanOrEqual(1);

    // Ensure all returned listings in public browse have approximate coordinates
    const found = res.body.data.listings.find((l) => l.id === createdListingId);
    expect(found).toBeDefined();
    expect(found.isApproximateLocation).toBe(true);
    expect(found.pickupAddressLine).toBeNull();
  });

  it('PATCH /api/v1/listings/:id updates listing details', async () => {
    const res = await request(app)
      .patch(`/api/v1/listings/${createdListingId}`)
      .set('Authorization', `Bearer ${verifiedDonorToken}`)
      .send({
        description: 'Updated description: includes extra chapatis',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.listing.description).toBe('Updated description: includes extra chapatis');
  });

  it('POST /api/v1/listings/:id/cancel cancels listing and sets status CANCELLED', async () => {
    const res = await request(app)
      .post(`/api/v1/listings/${createdListingId}/cancel`)
      .set('Authorization', `Bearer ${verifiedDonorToken}`)
      .send({ reason: 'Kitchen emergency' });

    expect(res.status).toBe(200);
    expect(res.body.data.listing.status).toBe('CANCELLED');
  });
});
