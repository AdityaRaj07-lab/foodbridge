import { z } from 'zod';

export const createRequestSchema = z.object({
  quantity: z
    .number({ required_error: 'Quantity is required' })
    .positive('Quantity must be greater than zero'),
  recipientAckInspection: z
    .literal(true, {
      errorMap: () => ({
        message: 'Recipient must acknowledge that they will inspect food safety at handover and may reject it',
      }),
    }),
  note: z.string().max(500).optional(),
}).strict();

export const acceptRequestSchema = z.object({
  recipientAckInspection: z.boolean().optional(),
  note: z.string().max(500).optional(),
}).strict();

export const declineRequestSchema = z.object({
  reason: z.string().max(500).optional(),
}).strict();

export const cancelRequestSchema = z.object({
  reason: z.string().max(500).optional(),
}).strict();

export const schedulePickupSchema = z
  .object({
    windowStart: z.string().datetime({ message: 'Pickup windowStart must be a valid ISO datetime' }),
    windowEnd: z.string().datetime({ message: 'Pickup windowEnd must be a valid ISO datetime' }),
    collectorType: z.enum(['RECIPIENT_STAFF', 'VOLUNTEER', 'OTHER'], {
      errorMap: () => ({
        message: "collectorType must be 'RECIPIENT_STAFF', 'VOLUNTEER', or 'OTHER'",
      }),
    }),
    collectorName: z
      .string({ required_error: 'Collector name is required' })
      .min(2, 'Collector name must be at least 2 characters'),
    collectorPhone: z.string().max(20).optional().nullable(),
    notes: z.string().max(500).optional().nullable(),
  })
  .strict()
  .refine(
    (data) => new Date(data.windowStart) < new Date(data.windowEnd),
    {
      message: 'Pickup windowStart must be earlier than windowEnd',
      path: ['windowEnd'],
    }
  );

export const confirmCollectedSchema = z.object({
  notes: z.string().max(500).optional(),
}).strict();

export const confirmDeliveredSchema = z.object({
  quantityReceived: z
    .number({ required_error: 'Quantity received is required' })
    .positive('Quantity received must be greater than zero'),
  inspectionAck: z.boolean().optional(),
  outcomeNote: z.string().max(500).optional(),
  note: z.string().max(500).optional(),
  notes: z.string().max(500).optional(),
}).strict();

export const reportFailedSchema = z.object({
  reason: z
    .string({ required_error: 'Failure reason is required' })
    .min(3, 'Failure reason must be at least 3 characters'),
}).strict();

export const createFeedbackSchema = z.object({
  rating: z
    .number({ required_error: 'Rating is required' })
    .int('Rating must be an integer')
    .min(1, 'Rating must be at least 1')
    .max(5, 'Rating cannot exceed 5'),
  comment: z.string().max(1000).optional(),
}).strict();

export const submitFeedbackSchema = createFeedbackSchema;
