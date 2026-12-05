# Security Notes — Digvijay Docs

**How this was checked:** an independent security review of the code (an AI security reviewer),
fixes for every Medium finding, then a repeatable black-box test against the running app:

```bash
node scripts/security-smoke.mjs [baseUrl]   # 59 checks; latest local run: 59/59 passed
```

The open-redirect guard, content validation and the zip-bomb guard also have unit tests (`npm test`).

## OWASP Top 10 (2021) coverage

| Category | Controls | Verified by |
|---|---|---|
| **A01 Broken access control** | Every API route calls `requireUser()` and then the pure permission rules (`src/modules/permissions`). No access → **404** (existence not leaked); read-only → **403**. Only owners can share or delete; the OWNER role can't be granted; extra fields (`ownerId`, `role`) are ignored. Login CSRF is blocked: JSON bodies require `application/json` (415). The post-login `?next=` redirect is checked to stay on this site. | smoke: anonymous 401 on 10 routes; IDOR 404 for a stranger on 7 operations; viewer/editor escalation 403; unit tests for 13 open-redirect variants |
| **A02 Cryptographic failures** | bcrypt passwords (cost 10); HS256 JWT checked with a fixed algorithm and a 32+ character secret; session cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` in production | smoke: cookie flags; `alg=none` and tampered tokens → 401 |
| **A03 Injection / XSS** | Prisma parameterized queries; document content is **validated against the editor schema** (unknown nodes rejected; links must be http(s), mailto or relative); imported HTML goes through the same schema with script execution disabled; React escapes all text; no `dangerouslySetInnerHTML`, `innerHTML` or `eval` | smoke: SQL-injection strings in login/ids; `javascript:` link and unknown node → 400; a `.md` with `<script>`, `onerror` and `javascript:` imports as clean text |
| **A04 Insecure design** | Request bodies capped while streaming (413, even without `Content-Length`); uploads ≤ 5 MB with a type allowlist (415); **.docx zip-bomb guard** (20 MB inflated budget); HTML size cap | smoke: 12 MB JSON and upload → 413; PDF → 415; unit test for the zip bomb |
| **A05 Security misconfiguration** | CSP (`frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, COOP, Permissions-Policy; no `X-Powered-By`; generic 500 messages; dev defaults never used in production (env validated with Zod) | smoke: headers and error bodies |
| **A06 Vulnerable components** | `npm audit --omit=dev`: 3 High, all one advisory (`effect` ReDoS) inside the **Prisma CLI** (build-time only, not reachable from requests). The only offered fix is a breaking downgrade, so it's accepted until Prisma ships a patch | `npm audit` |
| **A07 Auth failures** | Generic login error with equal timing for unknown emails; password 8–128 characters; 7-day token expiry; the user is re-loaded from the database on every request | smoke |
| **A08 Integrity failures** | No deserialization of untrusted code; lockfile committed; install scripts allow-listed (`npm install-scripts`) | code search |
| **A09 Logging** | Unexpected errors are logged server-side, and only a generic message is returned to the client | code review |
| **A10 SSRF** | The server makes **no outbound requests** with user input (imports are uploads, not URLs) | code search |

**Public links:** a document can be made viewable by anyone with its link. The link uses a separate
**random 128-bit token**, never the document id (cuids are not secret). Only the owner can turn it
on or off, and turning it off revokes the link immediately. The public endpoint returns only title,
content, date and owner name (no ids or emails) and sends `noindex` and `no-store`. Public documents
never appear in other users' dashboards, and editing still requires an Editor share.

Other: **reverse tabnabbing** is prevented (editor links don't use `window.open`; `rel="noopener"`).

## Accepted risks (documented, out of scope for the timebox)

- **No rate limiting** on login/signup. It would be the first thing to add next (per IP and per account).
- **Logout clears the cookie, but the token stays valid until it expires (7 days).** Next step: a
  `sessionVersion` claim.
- **Account enumeration** via signup (409) and sharing ("No user with that email"). This is the
  intended UX for a sharing demo.
- **Public demo accounts** (`*@demo.com` / `password123`) are seeded on purpose for reviewers.
  Don't seed real deployments.
- **Last-write-wins** saving with concurrent editors (an integrity issue, not a security one).
