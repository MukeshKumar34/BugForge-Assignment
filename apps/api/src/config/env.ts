import { resolve } from 'node:path';
import * as dotenv from 'dotenv';
import { z } from 'zod';

for (const envPath of [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), '../../.env'),
  resolve(process.cwd(), '../.env'),
]) {
  dotenv.config({ path: envPath });
}

const schema = z.object({
  MONGO_URI: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL: z.string().default('7d'),
  API_PORT: z.coerce.number().default(4000),
});

export const env = schema.parse(process.env);
