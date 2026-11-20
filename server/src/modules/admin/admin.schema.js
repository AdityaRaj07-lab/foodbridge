import { z } from 'zod';

export const suspendSchema = z.object({
  reason: z
    .string({ required_error: 'A mandatory suspension reason is required' })
    .min(5, 'Suspension reason must be at least 5 characters')
    .max(1000, 'Suspension reason cannot exceed 1000 characters'),
}).strict();
