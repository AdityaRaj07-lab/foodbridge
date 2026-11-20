import { z } from 'zod';

export const updateOrgSchema = z.object({
  name: z.string().min(2, 'Organisation name must be at least 2 characters').trim().optional(),
  description: z.string().optional().nullable(),
  addressLine: z.string().min(5, 'Address line must be at least 5 characters').trim().optional(),
  area: z.string().min(2, 'Area name is required').trim().optional(),
  city: z.string().default('Jaipur').optional(),
  latitude: z.number().min(26.5).max(27.5).optional(),
  longitude: z.number().min(75.5).max(76.2).optional(),
  contactPhone: z.string().min(10, 'Contact phone must be at least 10 digits').trim().optional(),
  registrationNumber: z.string().optional().nullable(),
  fssaiNumber: z.string().optional().nullable(),
  // Donor specific fields
  typicalSurplus: z.string().optional().nullable(),
  pickupHours: z.string().optional().nullable(),
});
