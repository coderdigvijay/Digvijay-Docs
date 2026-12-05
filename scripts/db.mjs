// Local Postgres for development, no Docker and no admin rights: embedded-postgres runs real
// Postgres binaries from node_modules with data in ./.pgdata. Production uses a managed Postgres
// (Neon/Render) — only DATABASE_URL changes.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";

const DATA_DIR = "./.pgdata";
const DB_NAME = "ajaia_docs";

const pg = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  user: "postgres",
  password: "postgres",
  port: 5433, // not 5432, so it never collides with a system-installed Postgres
  persistent: true,
  onLog: () => {},
});

if (!existsSync(DATA_DIR)) await pg.initialise();
await pg.start();
try {
  await pg.createDatabase(DB_NAME);
} catch {
  // Already exists on every run after the first.
}

console.log(`Postgres ready: postgresql://postgres:postgres@localhost:5433/${DB_NAME} (Ctrl+C to stop)`);

const shutdown = async () => {
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
// Keep the process alive so Ctrl+C stops the database cleanly.
setInterval(() => {}, 1 << 30);
