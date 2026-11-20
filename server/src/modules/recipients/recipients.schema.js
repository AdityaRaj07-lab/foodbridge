import { z } from 'zod';

export const updateCapacitiesSchema = z.object({
  capacities: z.array(
    z.object({
      unit: z.enum(['PORTIONS', 'KG', 'LITRES', 'PACKETS']),
      maxPerDay: z.number().positive('Capacity maxPerDay must be greater than zero'),
    }).strict()
  ).min(1, 'At least one capacity definition is required'),
}).strict();

export const updateCategoriesSchema = z.object({
  categories: z.array(
    z.object({
      categoryId: z.string().uuid('Invalid category ID'),
      preferred: z.boolean().default(false),
    }).strict()
  ),
}).strict();

const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const updateSettingsSchema = z.object({
  serviceRadiusKm: z.number().min(1, 'Service radius must be at least 1 km').max(50, 'Service radius cannot exceed 50 km').optional(),
  availableFrom: z.string().regex(timePattern, 'availableFrom must be in HH:mm format (e.g. 09:00)').optional().nullable(),
  availableTo: z.string().regex(timePattern, 'availableTo must be in HH:mm format (e.g. 21:00)').optional().nullable(),
  isAcceptingFood: z.boolean().optional(),
  beneficiariesNote: z.string().optional().nullable(),
}).strict();
