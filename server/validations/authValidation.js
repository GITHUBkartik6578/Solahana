import { z } from 'zod';
import { normalizePhone } from '../../src/utils/financialHealthCheck.js';
import { isValidAccountPhone } from '../../src/utils/phone.js';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long'),
  email: z.string().email('Please provide a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  phone: z
    .string({ error: 'Please enter a valid mobile number.' })
    .transform(normalizePhone)
    .refine(isValidAccountPhone, 'Please enter a valid mobile number.'),
  city: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
  isAdminLogin: z.boolean().optional(),
});

export const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long').optional(),
  phone: z.string().optional(),
  city: z.string().optional(),
  avatar: z.string().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters long').optional().or(z.literal('')),
});
