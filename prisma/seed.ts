// Idempotent demo data: safe to run on every deploy. Accounts are listed in the README and login page.
import { existsSync } from "node:fs";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { resolveRuntimeDatabaseUrl } from "../src/lib/database-url";
import { DEV_DATABASE_URL } from "../src/lib/dev-defaults";

if (existsSync(".env")) process.loadEnvFile(".env");
const url = resolveRuntimeDatabaseUrl() ?? DEV_DATABASE_URL;
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

const DEMO_PASSWORD = "password123";
const USERS = [
  { email: "alice@demo.com", name: "Alice Chen" },
  { email: "bob@demo.com", name: "Bob Martin" },
  { email: "carol@demo.com", name: "Carol Diaz" },
];

const WELCOME_CONTENT = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Welcome to Digvijay Docs" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "This document is owned by Alice and shared with Bob as a " },
        { type: "text", marks: [{ type: "bold" }], text: "Viewer" },
        { type: "text", text: "." },
      ],
    },
    {
      type: "bulletList",
      content: ["Create and format documents", "Import .txt, .md or .docx", "Share as Viewer or Editor"].map(
        (text) => ({ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text }] }] }),
      ),
    },
  ],
};

async function main() {
  // Demo accounts are wanted on the reviewer deployment; set SEED_DEMO_DATA=false anywhere else.
  if (process.env.SEED_DEMO_DATA === "false") {
    console.log("SEED_DEMO_DATA=false — skipping demo data.");
    return;
  }
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const [alice, bob] = await Promise.all(
    USERS.map((u) =>
      db.user.upsert({ where: { email: u.email }, update: {}, create: { ...u, passwordHash } }),
    ),
  );

  // Fixed id keeps the welcome doc from duplicating on re-seed.
  const welcome = await db.document.upsert({
    where: { id: "seed-welcome-doc" },
    update: {},
    create: { id: "seed-welcome-doc", title: "Welcome to Digvijay Docs", content: WELCOME_CONTENT, ownerId: alice.id },
  });
  await db.documentShare.upsert({
    where: { documentId_userId: { documentId: welcome.id, userId: bob.id } },
    update: {},
    create: { documentId: welcome.id, userId: bob.id, role: "VIEWER" },
  });

  console.log(`Seeded ${USERS.length} users (password: ${DEMO_PASSWORD}) and the welcome document.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
