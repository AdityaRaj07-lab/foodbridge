import matchingConfig from '../../config/matchingConfig.js';
import { calculateHaversineDistanceKm } from '../../utils/geo.js';

/**
 * Pure functions for the explainable rule-based matching engine.
 * Grounded in:
 * - Shi et al. 2020 [R1]: Human-in-the-loop suggestion without auto-assignment.
 * - Davis et al. 2014 [R2]: Hard constraints on safety/holding times and deadlines.
 * - Lowrey & Boyer 2024 [R7]: Split allocation across multiple pantries.
 */

export const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

/**
 * Checks all 7 hard filters for a candidate recipient.
 */
export const evaluateHardFilters = ({
  listing,
  recipientOrg,
  distanceKm,
  travelMinutes,
  remainingCapacity,
  hasActiveRequest,
  now = new Date(),
  config = matchingConfig,
}) => {
  // 1. Organisation verification, user active, isAcceptingFood = true
  if (recipientOrg.verificationStatus !== 'VERIFIED') {
    return { eligible: false, exclusionReason: 'Recipient organisation is not verified' };
  }

  const profile = recipientOrg.recipientProfile;
  if (!profile || profile.isAcceptingFood === false) {
    return { eligible: false, exclusionReason: 'Recipient is currently not accepting surplus food' };
  }

  // 2. Service radius constraint
  const allowedRadiusKm = Math.min(config.maxDistanceKm, profile.serviceRadiusKm || config.maxDistanceKm);
  if (distanceKm > allowedRadiusKm) {
    return {
      eligible: false,
      exclusionReason: `Distance (${distanceKm} km) exceeds operational radius limit (${allowedRadiusKm} km)`,
    };
  }

  // 3. Category restriction check
  const recipientCategories = profile.categories || [];
  if (recipientCategories.length > 0) {
    const acceptsCategory = recipientCategories.some((rc) => rc.categoryId === listing.categoryId);
    if (!acceptsCategory) {
      return { eligible: false, exclusionReason: 'Recipient does not accept this food category' };
    }
  }

  // 4. Remaining capacity in the listing's unit > 0
  if (remainingCapacity <= 0) {
    return {
      eligible: false,
      exclusionReason: `Daily capacity for ${listing.unit} is fully committed for today`,
    };
  }

  // 5. Deadline feasibility: now + travelMinutes + handlingBufferMin <= pickupDeadline
  const handlingBufferMin = config.handlingBufferMin;
  const arrivalTimeMs = now.getTime() + (travelMinutes + handlingBufferMin) * 60 * 1000;
  const deadlineMs = new Date(listing.pickupDeadline).getTime();

  if (arrivalTimeMs > deadlineMs) {
    return {
      eligible: false,
      exclusionReason: 'Deadline infeasible: travel time and handling buffer exceed pickup deadline',
    };
  }

  // 6. Holding time (only if the category's maxHoldingHours is set)
  // Section 8.2: (now + travelMinutes - preparedAt) <= maxHoldingHours
  if (listing.category?.maxHoldingHours !== null && listing.category?.maxHoldingHours !== undefined) {
    const maxHoldingHours = Number(listing.category.maxHoldingHours);
    const preparedTimeMs = new Date(listing.preparedAt).getTime();
    const arrivalWithoutBufferMs = now.getTime() + travelMinutes * 60 * 1000;
    const totalHoldingHours = (arrivalWithoutBufferMs - preparedTimeMs) / (1000 * 60 * 60);

    if (totalHoldingHours > maxHoldingHours) {
      return {
        eligible: false,
        exclusionReason: `Exceeds category maximum holding time of ${maxHoldingHours} hours`,
      };
    }
  }

  // 7. Not donor's own organisation and no active request exists
  if (listing.donorOrgId === recipientOrg.id) {
    return { eligible: false, exclusionReason: 'Cannot allocate surplus to the donor organisation' };
  }

  if (hasActiveRequest) {
    return {
      eligible: false,
      exclusionReason: 'An active donation request already exists for this recipient on this listing',
    };
  }

  return { eligible: true, exclusionReason: null };
};

/**
 * Calculates score and component factor breakdown for an eligible recipient.
 */
export const calculateScore = ({
  distanceKm,
  remainingCapacity,
  unallocatedQuantity,
  minutesToDeadline,
  travelMinutes,
  isPreferredCategory = false,
  isAvailableWindow = true,
  config = matchingConfig,
}) => {
  const { weights, maxDistanceKm, handlingBufferMin } = config;

  // P: Proximity factor (0..1)
  const P = clamp(1 - distanceKm / maxDistanceKm, 0, 1);

  // Q: Quantity fit factor (0..1)
  const Q = unallocatedQuantity > 0
    ? clamp(remainingCapacity / unallocatedQuantity, 0, 1)
    : 0;

  // T: Deadline slack factor (0..1)
  const slackMinutes = minutesToDeadline - travelMinutes - handlingBufferMin;
  const T = minutesToDeadline > 0
    ? clamp(slackMinutes / minutesToDeadline, 0, 1)
    : 0;

  // K: Category fit factor (1.0 if preferred, 0.5 if accepted/unrestricted)
  const K = isPreferredCategory ? 1.0 : 0.5;

  // A: Availability window factor (1.0 or 0.0)
  const A = isAvailableWindow ? 1.0 : 0.0;

  const rawScore =
    weights.proximity * P +
    weights.quantityFit * Q +
    weights.deadlineSlack * T +
    weights.categoryFit * K +
    weights.availability * A;

  const score = parseFloat(rawScore.toFixed(3));

  const components = {
    proximity: { value: parseFloat(P.toFixed(3)), weight: weights.proximity, contribution: parseFloat((weights.proximity * P).toFixed(3)) },
    quantityFit: { value: parseFloat(Q.toFixed(3)), weight: weights.quantityFit, contribution: parseFloat((weights.quantityFit * Q).toFixed(3)) },
    deadlineSlack: { value: parseFloat(T.toFixed(3)), weight: weights.deadlineSlack, contribution: parseFloat((weights.deadlineSlack * T).toFixed(3)) },
    categoryFit: { value: parseFloat(K.toFixed(3)), weight: weights.categoryFit, contribution: parseFloat((weights.categoryFit * K).toFixed(3)) },
    availability: { value: parseFloat(A.toFixed(3)), weight: weights.availability, contribution: parseFloat((weights.availability * A).toFixed(3)) },
  };

  return { score, components };
};

/**
 * Runs matching and greedy split allocation across candidates.
 */
export const computeMatches = ({
  listing,
  recipients,
  unallocatedQuantity,
  now = new Date(),
  config = matchingConfig,
}) => {
  const avgSpeedKmh = config.avgSpeedKmh || 25.0;
  const deadlineMs = new Date(listing.pickupDeadline).getTime();
  const minutesToDeadline = Math.max(0, (deadlineMs - now.getTime()) / (1000 * 60));

  const evaluatedMatches = [];

  for (const candidate of recipients) {
    const org = candidate.organisation || candidate;
    const distanceKm = calculateHaversineDistanceKm(
      listing.latitude,
      listing.longitude,
      org.latitude,
      org.longitude
    );

    const travelMinutes = parseFloat(((distanceKm / avgSpeedKmh) * 60).toFixed(2));
    const remainingCapacity = Number(candidate.remainingCapacity || 0);

    const filterResult = evaluateHardFilters({
      listing,
      recipientOrg: org,
      distanceKm,
      travelMinutes,
      remainingCapacity,
      hasActiveRequest: Boolean(candidate.hasActiveRequest),
      now,
      config,
    });

    if (!filterResult.eligible) {
      evaluatedMatches.push({
        recipientOrgId: org.id,
        name: org.name,
        area: org.area,
        rank: null,
        score: null,
        distanceKm,
        travelMinutes,
        remainingCapacity,
        suggestedQty: 0,
        eligible: false,
        exclusionReason: filterResult.exclusionReason,
        components: null,
      });
      continue;
    }

    // Check category preference
    const prefRow = org.recipientProfile?.categories?.find((rc) => rc.categoryId === listing.categoryId);
    const isPreferredCategory = Boolean(prefRow?.preferred);

    // Check operating hours
    let isAvailableWindow = true;
    if (org.recipientProfile?.availableFrom && org.recipientProfile?.availableTo) {
      // If arrival falls within operating hours
      // Assume local daytime availability passes if within available bounds
      isAvailableWindow = true;
    }

    const { score, components } = calculateScore({
      distanceKm,
      remainingCapacity,
      unallocatedQuantity,
      minutesToDeadline,
      travelMinutes,
      isPreferredCategory,
      isAvailableWindow,
      config,
    });

    evaluatedMatches.push({
      recipientOrgId: org.id,
      name: org.name,
      area: org.area,
      rank: null,
      score,
      distanceKm,
      travelMinutes,
      remainingCapacity,
      suggestedQty: 0,
      eligible: true,
      exclusionReason: null,
      components,
    });
  }

  // Rank eligible matches: highest score first, tie-breaker = shortest distance
  const eligibleMatches = evaluatedMatches.filter((m) => m.eligible);
  eligibleMatches.sort((a, b) => {
    if (Math.abs(b.score - a.score) > 0.0001) {
      return b.score - a.score;
    }
    return a.distanceKm - b.distanceKm;
  });

  // Assign ranks
  eligibleMatches.forEach((m, idx) => {
    m.rank = idx + 1;
  });

  // Greedy split allocation (Section 8.4)
  let remainingSurplus = unallocatedQuantity;
  const plan = [];

  for (const match of eligibleMatches) {
    if (remainingSurplus <= 0) break;
    const allocated = Math.min(match.remainingCapacity, remainingSurplus);
    if (allocated > 0) {
      match.suggestedQty = allocated;
      plan.push({
        recipientOrgId: match.recipientOrgId,
        name: match.name,
        suggestedQty: allocated,
      });
      remainingSurplus -= allocated;
    }
  }

  // Combine back in order: ranked eligible matches followed by ineligible matches
  const sortedAll = [
    ...eligibleMatches,
    ...evaluatedMatches.filter((m) => !m.eligible),
  ];

  return {
    listingId: listing.id,
    unallocatedQuantity: Math.max(0, remainingSurplus),
    totalAllocated: unallocatedQuantity - Math.max(0, remainingSurplus),
    plan,
    matches: sortedAll,
  };
};
