import { z } from 'zod';
import { STATUS_ENUM } from '../models/Consultation.js';
import { normalizePhone } from '../../src/utils/financialHealthCheck.js';
import { isValidAccountPhone } from '../../src/utils/phone.js';

export const bookConsultationSchema = z.object({
  fullName: z
    .string({ error: 'Full name is required' })
    .min(2, 'Full name must be at least 2 characters'),

  email: z
    .string({ error: 'Email address is required' })
    .email('Please provide a valid email address'),

  phone: z
    .string({ error: 'Please enter a valid mobile number.' })
    .transform(normalizePhone)
    .refine(isValidAccountPhone, 'Please enter a valid mobile number.'),

  city: z.string().optional().default(''),

  goal: z.string().optional().default('Financial Planning'),

  consultationMode: z.string().optional().default('Phone Call'),

  preferredDate: z
    .string()
    .refine((value) => !Number.isNaN(new Date(value).getTime()), 'Please provide a valid preferred date.')
    .optional()
    .default(() => new Date().toISOString().split('T')[0]),

  preferredTime: z.string().optional().default('Morning (9 AM - 12 PM)'),

  message: z.string().optional().default(''),
});


export const updateStatusSchema = z.object({
  status: z.enum(STATUS_ENUM, { error: 'A valid consultation status is required' }),
  meetingLink: z.string().optional().default(''),
  notes: z.string().optional().default(''),
});
