/**
 * Date and timezone utilities for FoodBridge.
 * Per specification: All database timestamps are UTC, but operational "day"
 * boundaries for daily capacities and quotas are evaluated in Asia/Kolkata (IST).
 */

export const getKolkataDayBounds = (date = new Date()) => {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const kolkataDateStr = formatter.format(date); // 'YYYY-MM-DD'
  const startOfDay = new Date(`${kolkataDateStr}T00:00:00.000+05:30`);
  const endOfDay = new Date(`${kolkataDateStr}T23:59:59.999+05:30`);
  return { kolkataDateStr, startOfDay, endOfDay };
};
