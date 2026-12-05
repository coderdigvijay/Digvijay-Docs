import "server-only";
import { z } from "zod";
import { resolveRuntimeDatabaseUrl } from "@/lib/database-url";
import { DEV_DATABASE_URL, DEV_SESSION_SECRET } from "@/lib/dev-defaults";

// Local dev is zero-config (embedded Postgres via `npm run db`); production must set every value,
// so a missing secret fails loudly on first use instead of silently using a dev default.
// Validation is lazy on purpose: `next build` imports route modules with NODE_ENV=production but
// without runtime secrets, so validating at import time would break every build.
const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required in production"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
});

type Env = z.infer<typeof schema>;
let cached: Env | undefined;

export function getEnv(): Env {
  if (cached) return cached;
  const isProd = process.env.NODE_ENV === "production";
  cached = schema.parse({
    DATABASE_URL: resolveRuntimeDatabaseUrl() ?? (isProd ? undefined : DEV_DATABASE_URL),
    SESSION_SECRET: process.env.SESSION_SECRET ?? (isProd ? undefined : DEV_SESSION_SECRET),
  });
  return cached;
}
