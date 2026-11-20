import { z } from 'zod';

export const updateCategorySchema = z.object({
  maxHoldingHours: z.number().positive().nullable().optional(),
  requiresColdChain: z.boolean().optional(),
});
