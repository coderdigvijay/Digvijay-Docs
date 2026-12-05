# Submission — Digvijay Docs

Ajaia LLC · AI-Native Full Stack Developer assignment.

- **Live product:** https://digvijay-docs.vercel.app
- **Walkthrough video:** https://youtu.be/h7z33m9zZwQ
- **Google Drive folder:** https://drive.google.com/drive/folders/13TfuuzcAwFojxq7XBlBfqZKqp5iw-DV7?usp=sharing
- **Source code (GitHub):** https://github.com/coderdigvijay/Digvijay-Docs

## Test accounts (password for all: `password123`)

| Account | Use it to see |
|---|---|
| `alice@demo.com` | Owner of "Welcome to Digvijay Docs" (shared with Bob as Viewer) |
| `bob@demo.com` | "Shared with me", Viewer mode (read-only) |
| `carol@demo.com` | No access: Alice's document returns "not found" |

The login page has one-click buttons that fill in these accounts. You can also sign up with any
email address.

**Quick review path (about 3 minutes):** log in as Alice → New document → format text and reload
(the formatting is kept) → Share → add `bob@demo.com` as Viewer → turn on "Anyone with the link"
and open that link in a private window (no login) → log in as Bob (read-only) → log in as Carol
(not found) → Import `docs/samples/project-brief.docx` (in the zip / repo).

## What's included (Drive folder + GitHub)

| Item | Where |
|---|---|
| Source code | `Digvijay-Docs-source.zip` in the Drive folder, and the GitHub repo |
| Setup and run instructions | `README.md` |
| Architecture note | `ARCHITECTURE.md` |
| AI workflow note | `AI_WORKFLOW.md` |
| Security notes (OWASP Top 10) | `SECURITY.md` |
| Screenshots | `docs/screenshots/01–13` (in the zip / repo) |
| Sample import files | `docs/samples/` (`.md`, `.docx`) |
| Video link | `VIDEO_URL.txt` |
| Automated tests | `npm test` (Vitest, 60 tests), `node scripts/security-smoke.mjs` (59 security checks against a running app) |
| CI/CD | GitHub Actions: typecheck, lint, tests, build on every push |

## What works end to end (all verified in a real browser)

- **Accounts:** sign up, log in, log out; seeded demo users.
- **Documents:** create, rename, delete. Rich text: bold, italic, underline, strikethrough, inline
  code, H1/H2, text colour and size, highlight, alignment, bulleted, numbered and check lists,
  quotes, code blocks, dividers, links, clear formatting. Autosave with save status, Ctrl+S and a
  word count. Formatting is identical after a reload.
- **File upload:** `.txt`, `.md` and `.docx` (≤ 5 MB) become a new editable document. Supported
  types are shown in the UI.
- **Sharing:** one owner per document; share by email as **Viewer** or **Editor**; change role or
  remove access; "My documents" vs "Shared with me". All access is enforced on the server
  (no access → 404, read-only → 403).
- **Public links:** "Anyone with the link can view", with no login needed; revocable; editing still
  requires an Editor share.
- **Reliability:** edit-conflict protection (no silent overwrites between tabs or users).
- **Stretch:** version history (save, open in a new tab, restore), presence avatars, export to
  Markdown and Print/PDF, dashboard search and previews.

## What was deliberately left out, and why

The brief favours depth over breadth, so the core loop (edit → save → reload → share) was made
solid and verified first.

- **Real-time co-editing** (CRDT/Yjs): the largest item. Conflict detection plus presence covers
  the risk of silent data loss.
- **Comments and suggestion mode, images and tables:** each needs its own data model, import
  handling and sanitizing.
- **Password reset, OAuth and rate limiting:** see "Accepted risks" in SECURITY.md.

## What I'd build next with another 2–4 hours

1. Real-time co-editing with Yjs and a hosted provider, building on the existing presence feature.
2. Comments anchored to text ranges.
3. Rate limiting on login/signup, and revoking sessions on logout.
4. Playwright end-to-end tests in CI (today's browser checks were run by hand).
5. Storing the dashboard preview text in its own column instead of computing it on every list.

## Known limitations

- Markdown export drops underline, colour and highlight, because Markdown can't represent them.
- `.docx` import keeps text, headings, lists, bold and italic; images and tables are dropped.
- Demo accounts use a public password, on purpose, so reviewers can test sharing.
