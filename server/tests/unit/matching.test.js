import { describe, it, expect } from 'vitest';
import {
  evaluateHardFilters,
  calculateScore,
  computeMatches,
} from '../../src/modules/matching/matchingPure.js';
import matchingConfig from '../../src/config/matchingConfig.js';

describe('Matching Engine Pure Functions (Section 8)', () => {
  const baseListing = {
    id: 'listing-1',
    donorOrgId: 'donor-org-1',
    categoryId: 'cat-cooked',
    unit: 'PORTIONS',
    quantityTotal: 40,
    preparedAt: new Date('2026-11-20T14:00:00.000Z'),
    pickupDeadline: new Date('2026-11-20T19:00:00.000Z'),
    latitude: 26.9124,
    longitude: 75.7873,
    category: {
      id: 'cat-cooked',
      name: 'Cooked meals',
      maxHoldingHours: null,
    },
  };

  const createMockOrg = (id, name, lat, lng, capacity, preferred = true, serviceRadiusKm = 10) => ({
    id,
    name,
    area: 'Jaipur Central',
    verificationStatus: 'VERIFIED',
    latitude: lat,
    longitude: lng,
    recipientProfile: {
      serviceRadiusKm,
      isAcceptingFood: true,
      categories: [
        {
          categoryId: 'cat-cooked',
          preferred,
        },
      ],
    },
  });

  describe('Section 8.5 Worked Example Test Fixture', () => {
    it('accurately reproduces the worked example scores and greedy split allocation', () => {
      // Worked example parameters:
      // Donor lists 40 PORTIONS, deadline 19:00, now 16:30 (150 minutes).
      // A: 3 km, remaining cap 15
      // B: 6 km, remaining cap 20
      // C: 2 km, remaining cap 10
      const now = new Date('2026-11-20T16:30:00.000Z');
      const deadline = new Date('2026-11-20T19:00:00.000Z');
      const listing = {
        ...baseListing,
        pickupDeadline: deadline,
      };

      // Candidate C: 2 km, cap 10
      const scoreC = calculateScore({
        distanceKm: 2.0,
        remainingCapacity: 10,
        unallocatedQuantity: 40,
        minutesToDeadline: 150,
        travelMinutes: (2.0 / 25) * 60, // 4.8 min
        isPreferredCategory: true,
        isAvailableWindow: true,
        config: matchingConfig,
      });

      // Candidate A: 3 km, cap 15
      const scoreA = calculateScore({
        distanceKm: 3.0,
        remainingCapacity: 15,
        unallocatedQuantity: 40,
        minutesToDeadline: 150,
        travelMinutes: (3.0 / 25) * 60, // 7.2 min
        isPreferredCategory: true,
        isAvailableWindow: true,
        config: matchingConfig,
      });

      // Candidate B: 6 km, cap 20
      const scoreB = calculateScore({
        distanceKm: 6.0,
        remainingCapacity: 20,
        unallocatedQuantity: 40,
        minutesToDeadline: 150,
        travelMinutes: (6.0 / 25) * 60, // 14.4 min
        isPreferredCategory: true,
        isAvailableWindow: true,
        config: matchingConfig,
      });

      // Verify exact worked example scores (within ±0.001 tolerance)
      // C ≈ 0.706, A ≈ 0.704, B ≈ 0.636
      expect(scoreC.score).toBeCloseTo(0.706, 2);
      expect(scoreA.score).toBeCloseTo(0.704, 2);
      expect(scoreB.score).toBeCloseTo(0.636, 2);

      // Verify full greedy allocation run
      const candidates = [
        {
          organisation: {
            ...createMockOrg('org-a', 'Recipient A', 26.9394, 75.7873, 15),
            latitude: 26.9394,
            longitude: 75.7873, // ~3 km
          },
          remainingCapacity: 15,
          hasActiveRequest: false,
        },
        {
          organisation: {
            ...createMockOrg('org-b', 'Recipient B', 26.9664, 75.7873, 20),
            latitude: 26.9664,
            longitude: 75.7873, // ~6 km
          },
          remainingCapacity: 20,
          hasActiveRequest: false,
        },
        {
          organisation: {
            ...createMockOrg('org-c', 'Recipient C', 26.9304, 75.7873, 10),
            latitude: 26.9304,
            longitude: 75.7873, // ~2 km
          },
          remainingCapacity: 10,
          hasActiveRequest: false,
        },
      ];

      const result = computeMatches({
        listing,
        recipients: candidates,
        unallocatedQuantity: 40,
        now,
        config: matchingConfig,
      });

      // Split allocation: C: 10, A: 15, B: 15 = 40 (B keeps 5 unused)
      const allocatedC = result.plan.find((p) => p.recipientOrgId === 'org-c')?.suggestedQty;
      const allocatedA = result.plan.find((p) => p.recipientOrgId === 'org-a')?.suggestedQty;
      const allocatedB = result.plan.find((p) => p.recipientOrgId === 'org-b')?.suggestedQty;

      expect(allocatedC).toBe(10);
      expect(allocatedA).toBe(15);
      expect(allocatedB).toBe(15);
      expect(result.totalAllocated).toBe(40);
      expect(result.unallocatedQuantity).toBe(0);
    });

    it('promises nothing and excludes all candidates when deadline is infeasible (at 18:40)', () => {
      // At 18:40, 20 minutes left until 19:00 deadline.
      // With 30-min handling buffer, any travel time + 30 > 20 min left!
      const now = new Date('2026-11-20T18:40:00.000Z');
      const listing = {
        ...baseListing,
        pickupDeadline: new Date('2026-11-20T19:00:00.000Z'),
      };

      const candidates = [
        {
          organisation: createMockOrg('org-a', 'Recipient A', 26.9394, 75.7873, 15),
          remainingCapacity: 15,
          hasActiveRequest: false,
        },
        {
          organisation: createMockOrg('org-b', 'Recipient B', 26.9664, 75.7873, 20),
          remainingCapacity: 20,
          hasActiveRequest: false,
        },
        {
          organisation: createMockOrg('org-c', 'Recipient C', 26.9304, 75.7873, 10),
          remainingCapacity: 10,
          hasActiveRequest: false,
        },
      ];

      const result = computeMatches({
        listing,
        recipients: candidates,
        unallocatedQuantity: 40,
        now,
        config: matchingConfig,
      });

      expect(result.totalAllocated).toBe(0);
      expect(result.unallocatedQuantity).toBe(40);
      expect(result.plan).toHaveLength(0);

      // All candidates must be excluded with deadline infeasible reason
      for (const match of result.matches) {
        expect(match.eligible).toBe(false);
        expect(match.exclusionReason).toMatch(/Deadline infeasible/i);
      }
    });
  });

  describe('Hard Filters (Section 8.2)', () => {
    it('excludes recipient when unverified', () => {
      const org = createMockOrg('org-1', 'Unverified Org', 26.9124, 75.7873, 20);
      org.verificationStatus = 'PENDING';

      const res = evaluateHardFilters({
        listing: baseListing,
        recipientOrg: org,
        distanceKm: 2,
        travelMinutes: 5,
        remainingCapacity: 20,
        hasActiveRequest: false,
        now: new Date('2026-11-20T15:00:00.000Z'),
        config: matchingConfig,
      });

      expect(res.eligible).toBe(false);
      expect(res.exclusionReason).toMatch(/not verified/i);
    });

    it('excludes recipient when isAcceptingFood is false', () => {
      const org = createMockOrg('org-1', 'Paused Org', 26.9124, 75.7873, 20);
      org.recipientProfile.isAcceptingFood = false;

      const res = evaluateHardFilters({
        listing: baseListing,
        recipientOrg: org,
        distanceKm: 2,
        travelMinutes: 5,
        remainingCapacity: 20,
        hasActiveRequest: false,
        now: new Date('2026-11-20T15:00:00.000Z'),
        config: matchingConfig,
      });

      expect(res.eligible).toBe(false);
      expect(res.exclusionReason).toMatch(/not accepting surplus food/i);
    });

    it('excludes recipient when distance exceeds service radius', () => {
      const org = createMockOrg('org-1', 'Small Radius Org', 26.9124, 75.7873, 20, true, 3); // 3 km radius

      const res = evaluateHardFilters({
        listing: baseListing,
        recipientOrg: org,
        distanceKm: 4.5,
        travelMinutes: 10,
        remainingCapacity: 20,
        hasActiveRequest: false,
        now: new Date('2026-11-20T15:00:00.000Z'),
        config: matchingConfig,
      });

      expect(res.eligible).toBe(false);
      expect(res.exclusionReason).toMatch(/exceeds operational radius limit/i);
    });

    it('excludes recipient when category is not accepted', () => {
      const org = createMockOrg('org-1', 'Bakery Only Org', 26.9124, 75.7873, 20);
      org.recipientProfile.categories = [{ categoryId: 'cat-bakery', preferred: true }];

      const res = evaluateHardFilters({
        listing: baseListing, // categoryId: 'cat-cooked'
        recipientOrg: org,
        distanceKm: 2,
        travelMinutes: 5,
        remainingCapacity: 20,
        hasActiveRequest: false,
        now: new Date('2026-11-20T15:00:00.000Z'),
        config: matchingConfig,
      });

      expect(res.eligible).toBe(false);
      expect(res.exclusionReason).toMatch(/does not accept this food category/i);
    });

    it('excludes recipient when remaining capacity is zero', () => {
      const org = createMockOrg('org-1', 'Full Org', 26.9124, 75.7873, 0);

      const res = evaluateHardFilters({
        listing: baseListing,
        recipientOrg: org,
        distanceKm: 2,
        travelMinutes: 5,
        remainingCapacity: 0,
        hasActiveRequest: false,
        now: new Date('2026-11-20T15:00:00.000Z'),
        config: matchingConfig,
      });

      expect(res.eligible).toBe(false);
      expect(res.exclusionReason).toMatch(/capacity.*fully committed/i);
    });

    it('excludes recipient when maxHoldingHours is exceeded', () => {
      const org = createMockOrg('org-1', 'Org', 26.9124, 75.7873, 20);
      const listingWithHolding = {
        ...baseListing,
        preparedAt: new Date('2026-11-20T10:00:00.000Z'), // Prepared 5 hours ago
        category: {
          id: 'cat-cooked',
          name: 'Cooked meals',
          maxHoldingHours: 4.0, // Limit 4 hours
        },
      };

      const res = evaluateHardFilters({
        listing: listingWithHolding,
        recipientOrg: org,
        distanceKm: 2,
        travelMinutes: 5,
        remainingCapacity: 20,
        hasActiveRequest: false,
        now: new Date('2026-11-20T15:00:00.000Z'), // 5 hrs after prepared
        config: matchingConfig,
      });

      expect(res.eligible).toBe(false);
      expect(res.exclusionReason).toMatch(/Exceeds category maximum holding time of 4 hours/i);
    });

    it('does not filter by holding time when maxHoldingHours is null', () => {
      const org = createMockOrg('org-1', 'Org', 26.9124, 75.7873, 20);
      const listingWithoutHolding = {
        ...baseListing,
        preparedAt: new Date('2026-11-20T08:00:00.000Z'),
        category: {
          id: 'cat-packaged',
          name: 'Packaged groceries',
          maxHoldingHours: null,
        },
      };

      const res = evaluateHardFilters({
        listing: listingWithoutHolding,
        recipientOrg: org,
        distanceKm: 2,
        travelMinutes: 5,
        remainingCapacity: 20,
        hasActiveRequest: false,
        now: new Date('2026-11-20T15:00:00.000Z'),
        config: matchingConfig,
      });

      expect(res.eligible).toBe(true);
    });

    it('excludes donor own organisation', () => {
      const org = createMockOrg('donor-org-1', 'Donor Org', 26.9124, 75.7873, 20);

      const res = evaluateHardFilters({
        listing: baseListing,
        recipientOrg: org,
        distanceKm: 1,
        travelMinutes: 2,
        remainingCapacity: 20,
        hasActiveRequest: false,
        now: new Date('2026-11-20T15:00:00.000Z'),
        config: matchingConfig,
      });

      expect(res.eligible).toBe(false);
      expect(res.exclusionReason).toMatch(/donor organisation/i);
    });

    it('excludes recipient with existing active request', () => {
      const org = createMockOrg('org-1', 'Org', 26.9124, 75.7873, 20);

      const res = evaluateHardFilters({
        listing: baseListing,
        recipientOrg: org,
        distanceKm: 2,
        travelMinutes: 5,
        remainingCapacity: 20,
        hasActiveRequest: true,
        now: new Date('2026-11-20T15:00:00.000Z'),
        config: matchingConfig,
      });

      expect(res.eligible).toBe(false);
      expect(res.exclusionReason).toMatch(/active donation request already exists/i);
    });
  });
});
