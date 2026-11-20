import { z } from 'zod';

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;

export const registerSchema = z.object({
  // User info
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z.string()
    .min(8, 'Password must be at least 8 characters long')
    .regex(passwordPattern, 'Password must contain uppercase, lowercase, and a number or special character'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters').trim(),
  phone: z.string().min(10, 'Phone must be at least 10 digits').optional(),
  role: z.enum(['DONOR', 'RECIPIENT'], {
    errorMap: () => ({ message: 'Role must be either DONOR or RECIPIENT' }),
  }),

  // Organisation info
  organisation: z.object({
    name: z.string().min(2, 'Organisation name must be at least 2 characters').trim(),
    type: z.enum([
      'RESTAURANT', 'CAFE', 'HOTEL', 'HOSTEL_MESS', 'CATERER', 'OTHER_FOOD_BUSINESS',
      'NGO', 'COMMUNITY_KITCHEN', 'SHELTER', 'FOOD_BANK', 'CHARITY', 'OTHER_RECIPIENT',
    ]),
    description: z.string().optional(),
    addressLine: z.string().min(5, 'Address line must be at least 5 characters').trim(),
    area: z.string().min(2, 'Area name is required (e.g. Malviya Nagar)').trim(),
    city: z.string().default('Jaipur'),
    latitude: z.number().min(26.5).max(27.5, 'Latitude must be in the Jaipur region (~26.8 to 27.1)'),
    longitude: z.number().min(75.5).max(76.2, 'Longitude must be in the Jaipur region (~75.6 to 75.9)'),
    contactPhone: z.string().min(10, 'Contact phone must be at least 10 digits').trim(),
    registrationNumber: z.string().optional(),
    fssaiNumber: z.string().optional(),
  }).strict(),
}).strict();

export const loginSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
}).strict();

export const updateMeSchema = z.object({
  fullName: z.string().min(2).optional(),
  phone: z.string().min(10).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string()
    .min(8)
    .regex(passwordPattern, 'Password must contain uppercase, lowercase, and a number or special character')
    .optional(),
}).strict().refine((data) => {
  if (data.newPassword && !data.currentPassword) {
    return false;
  }
  return true;
}, {
  message: 'Current password is required to set a new password',
  path: ['currentPassword'],
});
