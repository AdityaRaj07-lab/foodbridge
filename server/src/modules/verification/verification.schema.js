import { z } from 'zod';

export const submitVerificationSchema = z.object({
  registrationNumber: z.string().optional().nullable(),
  fssaiNumber: z.string().optional().nullable(),
  documentUrl: z.string().url('Must be a valid document URL').optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const adminDecisionSchema = z.object({
  decision: z.enum(['VERIFIED', 'REJECTED', 'SUSPENDED'], {
    errorMap: () => ({ message: 'Decision must be VERIFIED, REJECTED, or SUSPENDED' }),
  }),
  note: z.string().min(5, 'A clear review note (at least 5 characters) is required').trim(),
});
