export const matchingConfig = {
  weights: {
    proximity: 0.30,
    quantityFit: 0.25,
    deadlineSlack: 0.20,
    categoryFit: 0.15,
    availability: 0.10,
  },
  maxDistanceKm: 10.0,
  avgSpeedKmh: 25.0,
  handlingBufferMin: 30.0,
  holdMinutes: 30,
  tier1DistanceKm: 3.0,
  tierWidenDelayMinutes: 15,
};

export default matchingConfig;
