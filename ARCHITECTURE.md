# Architecture Note — Digvijay Docs

## What I prioritized, and why

The brief rewards **depth over breadth**, so the order was:

1. **A trustworthy core loop:** create → format → autosave → reload, with the exact formatting
   back. This is the main thing reviewers will try.
2. **Sharing that is really enforced on the server**, not just hidden in the UI. Access rules are
   pure functions with a unit-test matrix, and every API route goes through them.
3. **Import that produces a real editable document** (.txt / .md / .docx), not an attachment.
4. **Stretch, only after the core was verified in a browser:** Viewer/Editor roles (designed into
   sharing from the start because they were cheap), then export, then version history.

**Deliberately cut:** real-time co-editing (CRDT/Yjs), comments, images/tables, password reset,
OAuth, rate limiting. Each is either large or not asked for. Saving is last-write-wins
(see Tradeoffs).

## Shape of the system

One **Next.js 16 modular monolith**: UI and API in one deploy, with shared TypeScript types.

```
Browser (React 19, Tiptap 3, shadcn/ui)
  │  fetch via src/lib/api-client.ts  (one wrapper, typed errors)
  ▼
Next.js route handlers  src/app/api/**      thin: authenticate → validate (Zod) → call module
  │
  ├─ modules/auth         JWT session cookie (jose, HS256, httpOnly), bcrypt passwords
  ├─ modules/permissions  roleFor / canRead / canEdit / isOwner  (pure, unit-tested)
  ├─ modules/documents    the only place documents and shares are read/written
  ├─ modules/versions     snapshots + atomic restore
  ├─ modules/import       .txt/.md/.docx → HTML → editor JSON
  └─ modules/editor       the ONE Tiptap extension list (used by editor and import)
  │
  ▼
Prisma 7 → PostgreSQL   (embedded Postgres locally; managed Postgres in production)
```

`src/proxy.ts` (Next 16's replacement for middleware) only redirects pages by login state.
**It is not the security boundary.** Every API route authorizes on its own.

## Key decisions

| Decision | Why | Alternative rejected |
|---|---|---|
| Content stored as **Tiptap JSON** (Postgres `jsonb`) | Lossless round-trip of structure and marks; no HTML sanitizing on read | Storing HTML: the XSS surface and fidelity drift |
| **Same extension list** for editor and server import | Imported files can only contain what the editor supports; unknown or unsafe nodes are dropped | Separate converter that drifts from the editor schema |
| No access → **404**, read-only → **403** | Doesn't reveal that a document exists to people without access | 403 everywhere (leaks existence) |
| Owner kept in `Document.ownerId`, not in the share table | Exactly one owner by construction; sharing with yourself is impossible | An "OWNER" share row (can drift or duplicate) |
| Debounced autosave (1 s), one request in flight, latest-wins | Feels like Docs; never sends an older version after a newer one | Save button (worse UX) |
| Email/password + seeded demo accounts | Reviewers can test sharing with zero setup | OAuth (needs keys and accounts) |
| Local dev on `embedded-postgres` | No Docker and no admin rights; same SQL dialect as production | SQLite (differs from production; ephemeral on serverless) |
| Env validated **lazily** with Zod; dev defaults ignored in production | Production fails loudly without secrets, but `next build` still works | Validate at import (broke builds) |

## Tradeoffs and known limitations

- **Concurrent edits are last-write-wins.** Two editors typing at once overwrite each other.
  Next step: a `version` column with optimistic concurrency ("document changed" banner), then
  Yjs for real co-editing.
- **Upload size** is checked after the body is buffered. That's fine at 5 MB; streaming checks
  would be next. Some hosts cap request bodies at about 4.5 MB.
- **.docx fidelity:** text, headings, lists, bold and italic are kept; images and tables are
  dropped (stated in the UI).
- **No rate limiting** on login/signup.

## Testing

- **Vitest unit tests:** the full permission matrix (owner/editor/viewer/stranger ×
  read/edit/share/delete) and import text helpers.
- **API checks with curl** for every endpoint and error path (401/403/404/409/413/415).
- **End-to-end in a real browser (Playwright):** login → create → format → reload → share →
  Viewer read-only → stranger 404 → .docx import. Evidence is in the workspace's
  `docs/quality/TEST_EXECUTION_REPORT.md`; screenshots are in `docs/screenshots/`.
