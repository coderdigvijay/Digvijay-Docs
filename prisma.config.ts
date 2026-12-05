import { defineConfig } from "prisma/config";
import { existsSync } from "node:fs";
import { DEV_DATABASE_URL } from "./src/lib/dev-defaults";

// Prisma 7 no longer auto-loads .env; Node's built-in loader avoids a dotenv dependency.
if (existsSync(".env")) process.loadEnvFile(".env");

function resolveMigrationUrl(): string {
  const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (url) return url;
  // On Vercel a missing database must fail the deploy loudly, never fall back to localhost.
  if (process.env.VERCEL) throw new Error("No database URL: connect Neon to the Vercel project (Storage → Neon).");
  return DEV_DATABASE_URL;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  // Migrations need a direct (non-pooled) connection on Neon. DATABASE_URL_UNPOOLED is what the
  // Vercel × Neon integration injects; DIRECT_URL is the manual equivalent.
  datasource: { url: resolveMigrationUrl() },
});
