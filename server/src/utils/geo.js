/**
 * Computes great-circle distance between two coordinates in kilometers using the Haversine formula.
 */
export const calculateHaversineDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's mean radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
};

const toRad = (value) => (value * Math.PI) / 180;

/**
 * Returns a bounding box [minLat, maxLat, minLng, maxLng] for SQL pre-filtering.
 */
export const getBoundingBox = (lat, lng, distanceKm) => {
  const latDelta = distanceKm / 111.0;
  const lngDelta = distanceKm / (111.0 * Math.cos(toRad(lat)));
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
};
