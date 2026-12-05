// Which env var holds the database URL depends on how Postgres was attached to Vercel:
// Neon integration → DATABASE_URL (pooled) + DATABASE_URL_UNPOOLED; Prisma Postgres / Vercel
// Postgres-style → POSTGRES_URL (+ POSTGRES_URL_NON_POOLING), sometimes with DATABASE_URL set to
// an Accelerate `prisma+postgres://` URL that the pg driver adapter cannot use. Resolve once, here,
// so app runtime, migrations and the seed all agree. Only plain postgres:// URLs qualify.
const isPlainPostgres = (v: string | undefined): v is string => !!v && /^postgres(ql)?:\/\//i.test(v);

const first = (names: string[]) => names.map((n) => process.env[n]).find(isPlainPostgres);

/** Runtime connection (pooled where available). */
export const resolveRuntimeDatabaseUrl = () => first(["DATABASE_URL", "POSTGRES_URL", "POSTGRES_PRISMA_URL"]);

/** Migrations need a direct (non-pooled) connection; fall back to the runtime URL. */
export const resolveMigrationDatabaseUrl = () =>
  first(["DIRECT_URL", "DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING"]) ?? resolveRuntimeDatabaseUrl();
