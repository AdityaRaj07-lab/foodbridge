import { z } from 'zod';

export const createReportSchema = z.object({
  requestId: z.string().uuid().optional().nullable(),
  listingId: z.string().uuid().optional().nullable(),
  type: z.enum(['UNSAFE_FOOD', 'NO_SHOW', 'QUANTITY_MISMATCH', 'MISLEADING_LISTING', 'OTHER'], {
    errorMap: () => ({
      message: "Report type must be 'UNSAFE_FOOD', 'NO_SHOW', 'QUANTITY_MISMATCH', 'MISLEADING_LISTING', or 'OTHER'",
    }),
  }),
  description: z
    .string({ required_error: 'Description is required' })
    .min(5, 'Description must be at least 5 characters')
    .max(2000, 'Description cannot exceed 2000 characters'),
}).strict();

export const resolveReportSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'RESOLVED', 'DISMISSED'], {
    errorMap: () => ({
      message: "Status must be 'UNDER_REVIEW', 'RESOLVED', or 'DISMISSED'",
    }),
  }),
  resolution: z
    .string({ required_error: 'Resolution note is required' })
    .min(3, 'Resolution note must be at least 3 characters')
    .max(1000, 'Resolution note cannot exceed 1000 characters'),
}).strict();
