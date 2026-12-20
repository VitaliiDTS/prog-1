import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const registerSchema = z.object({
  email,
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    .max(128, 'Use at most 128 characters'),
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name')
    .max(80, 'Use at most 80 characters'),
  phone: z
    .string()
    .trim()
    .regex(
      /^\+?[\d\s()-]{7,20}$/,
      'Enter a phone number like +380 97 123 45 67',
    )
    .optional(),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name')
    .max(80, 'Use at most 80 characters'),
  phone: z
    .string()
    .trim()
    .regex(
      /^\+?[\d\s()-]{7,20}$/,
      'Enter a phone number like +380 97 123 45 67',
    )
    .or(z.literal(''))
    .optional(),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(128),
});

export type RegisterBody = z.infer<typeof registerSchema>;
export type LoginBody = z.infer<typeof loginSchema>;
export type UpdateProfileBody = z.infer<typeof updateProfileSchema>;
