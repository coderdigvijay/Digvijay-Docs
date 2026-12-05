# Digvijay Docs

A lightweight collaborative document editor, built for the Ajaia LLC AI-Native Full Stack
Developer assignment: create and format rich-text documents with autosave,
import `.txt` / `.md` / `.docx` files as new documents, and share a document with another user as
**Viewer** or **Editor**.

- **Live URL:** https://digvijay-docs.vercel.app
- **Architecture note:** [ARCHITECTURE.md](ARCHITECTURE.md) · **AI workflow note:** [AI_WORKFLOW.md](AI_WORKFLOW.md)

## Features

- **Documents:** create, rename, delete; rich text (bold, italic, underline, strikethrough, inline
  code, H1/H2, bulleted/numbered lists, quotes) with keyboard shortcuts; autosave with save status
  and Ctrl+S; word count.
- **Import:** `.txt`, `.md`, `.docx` (≤ 5 MB) → a new editable document.
- **Sharing:** share by email as **Viewer** (read-only) or **Editor**; change role or remove;
  "My documents" vs "Shared with me".
- **Public links:** the owner can turn on "Anyone with the link can view". The link opens a
  read-only page with **no login**; turning it off revokes the link.
- **Edit-conflict protection:** if a document changed since you opened it, you get a banner
  (Reload / Overwrite) instead of silently overwriting someone's work.
- **Version history:** save a version (header button), open any version read-only in a new tab,
  restore (the current state is snapshotted first, so a restore can be undone).
- **Presence:** avatars of other people who currently have the document open.
- **Export:** Markdown download; Print / Save as PDF.
- **Dashboard:** search titles and content, sort, one-line content previews.

## Demo accounts

| Email | Password | Seeded state |
|---|---|---|
| `alice@demo.com` | `password123` | Owns "Welcome to Digvijay Docs", shared with Bob as Viewer |
| `bob@demo.com` | `password123` | Sees the welcome doc under "Shared with me" (read-only) |
| `carol@demo.com` | `password123` | No access to Alice's document (gets "not found") |

You can also sign up with any email.

## Run locally (no Docker, no database install)

Requires **Node.js 22+** (developed on Node 26) and npm. Nothing else: no Docker, no Postgres install.

```bash
npm install          # also runs `prisma generate`
npm run db           # terminal 1: starts a local Postgres (embedded, port 5433, data in .pgdata/)
npx prisma migrate deploy  # terminal 2: create tables (first run only)
npm run db:seed            # demo users + welcome document (safe to re-run)
npm run dev                # http://localhost:3000
```

No `.env` is needed locally: development defaults live in `src/lib/dev-defaults.ts` and are
**ignored in production**. To override them, copy `.env.example` to `.env`.

## Tests and checks

```bash
npm test             # Vitest: permission matrix + validation
npm run typecheck    # next typegen + tsc --noEmit
npm run lint
npm run build
```

## Troubleshooting

- If `npm test` fails with `Cannot read properties of undefined (reading 'config')` after installing
  a single package, run a plain `npm install` once (an npm tree quirk seen during development).

## Supported file import

`.txt`, `.md` and `.docx`, up to **5 MB**. Each import becomes a **new editable document** titled
after the file name. From `.docx`, text, headings, lists, bold and italic are kept; images and tables
are dropped. Markdown export can't represent underline (Markdown has no underline).

## CI/CD (GitHub Actions → Vercel)

`.github/workflows/ci-cd.yml`:

| Trigger | Jobs |
|---|---|
| Every push / pull request | **CI**: typecheck → lint → unit tests → production build |
| Pull request (after CI passes) | **Preview deploy** to Vercel (URL in the job summary) |
| Push to `main` (after CI passes) | **Production deploy**: `vercel-build` runs `prisma migrate deploy` + the idempotent seed **before** `next build`, then a smoke check of `/login` on the live URL |

Nothing deploys and no migration runs unless CI passes. Vercel's own Git auto-deploys are off
(`vercel.json`), so the workflow is the only deployer. A failing migration fails the deploy, and the
previous version stays live.

**One-time setup**
1. **Vercel:** create a project from this repo (Framework: Next.js) and attach Postgres: **Prisma Postgres** (offered on the import screen) or Storage → **Neon** →
   connect to the project. This injects `DATABASE_URL` (pooled, used at runtime) and
   `DATABASE_URL_UNPOOLED` (direct, used for migrations) into every environment.
2. In Vercel → Project → Settings → Environment Variables, add **`SESSION_SECRET`** (32+ random
   characters: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`).
   Optional: `SEED_DEMO_DATA=false` to skip the demo accounts.
3. In GitHub → Settings → Secrets and variables → Actions, add **`VERCEL_TOKEN`**
   (vercel.com/account/tokens), **`VERCEL_ORG_ID`** and **`VERCEL_PROJECT_ID`** (Vercel project
   settings).
4. Push to `main` and watch the **CI/CD** workflow in the Actions tab.

Manual alternative (no CI): set the same env vars and run `npm run vercel-build`. Production refuses
to start without `DATABASE_URL` and `SESSION_SECRET` (validated in `src/lib/env.ts`), and a
deploy with no database configured fails with a clear message (`prisma.config.ts`).

## Project layout

```
src/
  app/            pages and API route handlers (thin: parse → call module → respond)
  modules/
    auth/         sessions (JWT cookie), signup/login, getCurrentUser
    permissions/  pure access rules (owner / editor / viewer), unit-tested
    documents/    document + sharing service, Zod schemas, shared API types
    import/       .txt / .md / .docx → editor JSON
    editor/       the single Tiptap extension list (used by editor AND import)
  components/     UI (shadcn/ui primitives in components/ui)
  hooks/          reusable React hooks (useAutosave)
  lib/            db client, env validation, error helpers, API client
  proxy.ts        page redirects by login state (UX only; APIs authorize themselves)
prisma/           schema, migrations, idempotent seed
```
