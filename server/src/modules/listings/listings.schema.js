import { z } from 'zod';

export const createListingSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters long').trim(),
  description: z.string().max(1000).optional().nullable(),
  categoryId: z.string().uuid('Invalid category ID'),
  quantityTotal: z.number().positive('Quantity must be greater than zero'),
  unit: z.enum(['PORTIONS', 'KG', 'LITRES', 'PACKETS'], {
    errorMap: () => ({ message: 'Unit must be PORTIONS, KG, LITRES, or PACKETS' }),
  }),
  isVegetarian: z.boolean(),
  allergenNotes: z.string().max(300).optional().nullable(),
  storageCondition: z.enum(['ROOM_TEMP', 'HOT_HELD', 'REFRIGERATED', 'FROZEN'], {
    errorMap: () => ({ message: 'Storage condition must be ROOM_TEMP, HOT_HELD, REFRIGERATED, or FROZEN' }),
  }),
  packagingNotes: z.string().max(300).optional().nullable(),
  preparedAt: z.string().datetime({ message: 'preparedAt must be a valid ISO 8601 datetime' }),
  pickupDeadline: z.string().datetime({ message: 'pickupDeadline must be a valid ISO 8601 datetime' }),
  pickupInstructions: z.string().max(500).optional().nullable(),
  pickupAddressLine: z.string().min(5, 'Pickup address line must be at least 5 characters').trim(),
  pickupArea: z.string().min(2, 'Pickup area is required (e.g. Malviya Nagar)').trim(),
  latitude: z.number().min(26.5).max(27.5, 'Latitude must be in the Jaipur region (~26.8 to 27.1)'),
  longitude: z.number().min(75.5).max(76.2, 'Longitude must be in the Jaipur region (~75.6 to 75.9)'),
  safetyDeclared: z.boolean().refine((val) => val === true, {
    message: 'Mandatory food safety declaration must be accepted prior to publishing a surplus listing',
  }),
  isDemo: z.boolean().optional().default(false),
  isPerishable: z.boolean().optional(),
  expiresAt: z.string().optional(),
  transportRequirements: z.any().optional(),
  handlingInstructions: z.string().optional(),
}).strict().refine((data) => {
  const prepared = new Date(data.preparedAt);
  const deadline = new Date(data.pickupDeadline);
  return deadline > prepared;
}, {
  message: 'Pickup deadline must be after food preparation time',
  path: ['pickupDeadline'],
});

export const updateListingSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().max(1000).optional().nullable(),
  isVegetarian: z.boolean().optional(),
  allergenNotes: z.string().max(300).optional().nullable(),
  storageCondition: z.enum(['ROOM_TEMP', 'HOT_HELD', 'REFRIGERATED', 'FROZEN']).optional(),
  packagingNotes: z.string().max(300).optional().nullable(),
  pickupDeadline: z.string().datetime().optional(),
  pickupInstructions: z.string().max(500).optional().nullable(),
  pickupAddressLine: z.string().min(5).optional(),
  pickupArea: z.string().min(2).optional(),
  latitude: z.number().min(26.5).max(27.5).optional(),
  longitude: z.number().min(75.5).max(76.2).optional(),
}).strict();

export const queryListingsSchema = z.object({
  unit: z.enum(['PORTIONS', 'KG', 'LITRES', 'PACKETS']).optional(),
  categoryId: z.string().uuid().optional(),
  maxDistanceKm: z.coerce.number().positive().max(50).optional(),
  lat: z.coerce.number().min(26.5).max(27.5).optional(),
  lng: z.coerce.number().min(75.5).max(76.2).optional(),
  deadlineBefore: z.string().datetime().optional(),
  status: z.enum(['AVAILABLE', 'DRAFT', 'FULLY_ALLOCATED', 'COMPLETED', 'EXPIRED', 'CANCELLED']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().optional(),
  includeDemo: z.string().transform((v) => v === 'true').optional(),
});
