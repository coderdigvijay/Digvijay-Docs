# AI Workflow Note — Digvijay Docs

## Tools

- **Claude Code** (CLI in VS Code) as the main tool. I set it up as a small engineering team: one
  **orchestrator** session that plans, owns the contracts and verifies the work, plus **specialist
  sub-agents** (backend, frontend ×2, security reviewer, architecture reviewer) started on demand
  with written briefs.
- **Playwright (via MCP)**, driven by the orchestrator, for end-to-end checks in a real browser.
- Project rules (`CLAUDE.md`), task tracking, handoff templates and quality gates lived in the
  workspace, so every agent worked to the same standards.

## Where AI materially sped things up

1. **Parallel build once the contracts were fixed.** I wrote the API contract, DB schema and shared
   TypeScript types first. Then one backend and two frontend agents built against them at the same
   time, each owning separate files. Auth, documents, sharing, import, dashboard and editor went
   from scaffold to browser-verified in about **26 minutes**.
2. **Independent reviews in parallel with feature work.** A security reviewer and an architecture
   reviewer read the code while stretch features were being built. Their findings came back with
   file:line evidence and concrete fixes.
3. **Checking things I'd otherwise look up.** Agents read the *installed* Next.js 16, Prisma 7 and
   Tiptap 3 type definitions and docs instead of relying on memory. Those versions have breaking
   changes: `middleware.ts` → `proxy.ts`, Prisma 7 config and driver adapters, StarterKit now
   bundling Underline.
4. **Repeatable security testing.** A 52-check black-box script (`scripts/security-smoke.mjs`)
   covering the OWASP Top 10, which I re-ran after every fix.

## What AI output I changed or rejected

AI produced wrong or risky output regularly. The process was built to catch it. Real examples:

| AI output | Problem | What I did |
|---|---|---|
| `npm install prisma@latest` | Installed an **8.0 release candidate**, mismatched with the 7.x client | Pinned both to stable 7.10.1 |
| Route matcher for page redirects | A shell write lost one backslash: `\\.` became `\.`, which means "any character", so **auth redirects silently stopped working** on most pages. Build and typecheck passed | Caught by my curl redirect tests; fixed and re-verified |
| My own advice to an agent: "allow `next` if it starts with `/` but not `//`" | The security review showed `/%09/evil.example` bypasses it: URL parsing strips the tab and makes it an **open redirect** | Replaced with an origin comparison and 13 unit tests |
| Scaffold defaults (`cacheComponents: true`) | The login page threw prerender errors, and every page here is per-user anyway | Turned it off |
| Env validation at import time | **Broke `next build`**, which runs without production secrets | Made validation lazy; production still fails loudly on first use |
| Agents reporting "done" | None of them had a browser. Their curl and type checks passed, yet a doubled page title and a broken route only showed up in the browser | I ran every user flow in Playwright before accepting any task |
| `jszip` used through another package's dependency | A fresh deploy install might not make it available | Made it an explicit dependency |
| Content validation (first version) | Checked only the root node, so any stored JSON was accepted. One bad node makes the editor load **empty**, and the next autosave **wipes the document** | The server now validates content against the editor's own schema |
| Planning to use hosted Neon from the start | You preferred a fast local loop with no Docker | Switched to `embedded-postgres` locally; Neon only at deploy |
| Several agents installing packages at once | Their installs collided and broke the test runner for everyone | One owner for dependency changes; a clean `npm install` restored it |

## How I verified correctness, UX and reliability

- **Contracts first, single sources of truth:** one Tiptap extension list for both the editor and
  the server import; one set of permission rules used by both the API and the UI; shared limits and
  types.
- **Automated tests (Vitest, 44+):** the full permission matrix, content schema validation, the
  zip-bomb guard, the open-redirect guard, and import helpers.
- **API checks with curl** for every endpoint and error code (401/403/404/409/413/415).
- **End-to-end in a real browser (Playwright)**, for every feature, as the user would use it:
  login → create → format → reload (formatting intact) → share → Viewer is read-only → stranger
  gets 404 → .docx import → export → version restore. Screenshots are in `docs/screenshots/`.
- **Security:** an independent review (0 Critical/High; 3 Mediums fixed), then
  `scripts/security-smoke.mjs` → 52/52 (details in [SECURITY.md](SECURITY.md)).
- **Architecture review:** 8 findings (duplicated role logic and constants); the 6 that mattered
  were fixed.
- **Rule I held to:** nothing counted as done until I had run its check and seen the output. Every
  run is recorded with its actual result.

## What I'd do differently

Give the frontend agents browser access from the start. The browser caught issues that
type-checks and curl did not, and having the agents find them first would have saved review
round-trips.
