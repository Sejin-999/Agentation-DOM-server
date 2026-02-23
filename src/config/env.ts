import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4180),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  LOG_PRETTY: z.enum(['true', 'false']).default('true'),
  INBOUND_LOG_DETAIL: z.enum(['summary', 'full']).default('summary'),
  ADMIN_TOKEN: z.string().optional(),
  DEFAULT_ENDPOINT_KEY: z.string().default('local-dev'),
  DEFAULT_ENDPOINT_SECRET: z.string().default('local-secret')
});

export type AppEnv = z.infer<typeof envSchema>;

export const env: AppEnv = envSchema.parse(process.env);
