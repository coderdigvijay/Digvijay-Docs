// Local-development fallbacks, used ONLY when NODE_ENV !== "production". Single source for
// env.ts, proxy.ts, prisma.config.ts and the seed. Not secrets: they guard nothing outside localhost.
export const DEV_DATABASE_URL = "postgresql://postgres:postgres@localhost:5433/ajaia_docs";
export const DEV_SESSION_SECRET = "dev-only-insecure-session-secret-change-me-0123456789";
