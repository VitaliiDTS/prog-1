import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  WEB_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'Use a JWT secret of at least 32 characters'),
  JWT_TTL_SECONDS: z.coerce.number().int().positive().default(86_400),
  ORDER_AUTO_PROGRESS: z.stringbool().default(true),
  ORDER_MINUTE_SECONDS: z.coerce.number().positive().default(2),
  MONOBANK_TOKEN: z.string().trim().default(''),
  PAYMENT_CHECK_SECONDS: z.coerce.number().nonnegative().default(5),
  OSRM_URL: z.string().default(''),
  NOMINATIM_URL: z
    .string()
    .min(1)
    .default('https://nominatim.openstreetmap.org'),
  NOMINATIM_USER_AGENT: z
    .string()
    .min(1)
    .default('Leleka/0.1 (course project)'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  return envSchema.parse(config);
}
