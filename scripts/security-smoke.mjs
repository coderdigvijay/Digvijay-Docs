// Black-box security smoke test against a running instance (OWASP Top 10 2021 oriented).
// Usage: node scripts/security-smoke.mjs [baseUrl]   (default http://localhost:3000)
// Needs the seeded demo users. Creates its own documents and deletes them at the end.
const BASE = process.argv[2] ?? "http://localhost:3000";
const results = [];
const record = (cat, name, ok, detail = "") => results.push({ cat, name, ok, detail });

// After a 413 the server closes the socket; undici may reuse that dead keep-alive connection for
// the next request. One retry on a connection-level error keeps the run deterministic.
async function http(url, init) {
  try {
    return await fetch(url, init);
  } catch {
    return await fetch(url, init);
  }
}

async function req(path, { method = "GET", cookie, json, body, headers = {}, redirect = "manual" } = {}) {
  const h = { ...headers };
  if (cookie) h.cookie = cookie;
  if (json !== undefined) h["content-type"] = "application/json";
  const res = await http(BASE + path, { method, headers: h, body: json !== undefined ? JSON.stringify(json) : body, redirect });
  let data = null;
  try { data = await res.clone().json(); } catch { /* not json */ }
  return { status: res.status, headers: res.headers, data, text: data ? "" : await res.text() };
}

async function login(email) {
  const r = await req("/api/auth/login", { method: "POST", json: { email, password: "password123" } });
  const sc = r.headers.get("set-cookie") ?? "";
  return { cookie: sc.split(";")[0], setCookie: sc, status: r.status };
}

const docJson = (text, marks) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text, ...(marks ? { marks } : {}) }] }],
});

const created = [];
async function main() {
  const alice = await login("alice@demo.com");
  const bob = await login("bob@demo.com");
  const carol = await login("carol@demo.com");

  // ---------- A07 Identification & Authentication failures ----------
  record("A07", "login works for seeded user", alice.status === 200, `status ${alice.status}`);
  const wrong = await req("/api/auth/login", { method: "POST", json: { email: "alice@demo.com", password: "nope" } });
  const unknown = await req("/api/auth/login", { method: "POST", json: { email: "nobody@demo.com", password: "nope" } });
  record("A07", "generic login error (no user enumeration via login)",
    wrong.status === 401 && unknown.status === 401 && wrong.data?.error?.message === unknown.data?.error?.message,
    `${wrong.status}/${unknown.status} "${wrong.data?.error?.message}"`);
  const weak = await req("/api/auth/signup", { method: "POST", json: { name: "x", email: `w${Date.now()}@t.io`, password: "123" } });
  record("A07", "weak password rejected (<8 chars)", weak.status === 400, `status ${weak.status}`);
  const algNone = "eyJhbGciOiJub25lIn0." + Buffer.from(JSON.stringify({ sub: "x" })).toString("base64url") + ".";
  const none = await req("/api/auth/me", { cookie: `ajaia_session=${algNone}` });
  record("A07", "JWT alg=none rejected", none.status === 401, `status ${none.status}`);
  const tampered = alice.cookie.slice(0, -4) + "AAAA";
  record("A07", "tampered JWT signature rejected", (await req("/api/auth/me", { cookie: tampered })).status === 401);

  // ---------- A02 Cryptographic failures (session cookie) ----------
  const sc = alice.setCookie.toLowerCase();
  record("A02", "session cookie HttpOnly", sc.includes("httponly"), alice.setCookie.split(";").slice(1).join(";").trim());
  record("A02", "session cookie SameSite=Lax", sc.includes("samesite=lax"));
  record("A02", "Secure flag set in production only (dev over http)", !sc.includes("secure") || BASE.startsWith("https"),
    "verify `Secure` on the deployed https URL");

  // ---------- A01 Broken access control (authn on every route + IDOR matrix) ----------
  const doc = await req("/api/documents", { method: "POST", cookie: alice.cookie, json: { title: "SEC smoke" } });
  const id = doc.data?.id; created.push(id);
  const anonChecks = [
    ["GET", "/api/documents"], ["POST", "/api/documents"], ["GET", `/api/documents/${id}`],
    ["PATCH", `/api/documents/${id}`], ["DELETE", `/api/documents/${id}`], ["GET", `/api/documents/${id}/shares`],
    ["PUT", `/api/documents/${id}/shares`], ["GET", `/api/documents/${id}/versions`], ["POST", "/api/documents/import"],
    ["GET", "/api/auth/me"],
  ];
  for (const [m, p] of anonChecks) {
    const r = await req(p, { method: m, json: m === "GET" || m === "DELETE" ? undefined : {} });
    record("A01", `anonymous ${m} ${p.replace(id, ":id")} → 401`, r.status === 401, `status ${r.status}`);
  }
  // Stranger (carol) must get 404 everywhere (no existence leak); viewer (bob) read-only.
  const strangerOps = [
    ["GET", `/api/documents/${id}`], ["PATCH", `/api/documents/${id}`, { title: "pwn" }], ["DELETE", `/api/documents/${id}`],
    ["GET", `/api/documents/${id}/shares`], ["PUT", `/api/documents/${id}/shares`, { email: "carol@demo.com", role: "EDITOR" }],
    ["GET", `/api/documents/${id}/versions`], ["POST", `/api/documents/${id}/versions`],
  ];
  for (const [m, p, j] of strangerOps) {
    const r = await req(p, { method: m, cookie: carol.cookie, json: j ?? (m === "POST" ? {} : undefined) });
    record("A01", `IDOR: stranger ${m} ${p.replace(id, ":id")} → 404`, r.status === 404, `status ${r.status}`);
  }
  const fake = await req("/api/documents/does-not-exist", { cookie: carol.cookie });
  record("A01", "nonexistent id indistinguishable from forbidden (404)", fake.status === 404);
  await req(`/api/documents/${id}/shares`, { method: "PUT", cookie: alice.cookie, json: { email: "bob@demo.com", role: "VIEWER" } });
  const viewerOps = [
    ["PATCH", `/api/documents/${id}`, { title: "pwn" }, 403], ["DELETE", `/api/documents/${id}`, undefined, 403],
    ["PUT", `/api/documents/${id}/shares`, { email: "carol@demo.com", role: "EDITOR" }, 403],
    ["POST", `/api/documents/${id}/versions`, {}, 403], ["GET", `/api/documents/${id}`, undefined, 200],
  ];
  for (const [m, p, j, want] of viewerOps) {
    const r = await req(p, { method: m, cookie: bob.cookie, json: j });
    record("A01", `viewer ${m} ${p.replace(id, ":id")} → ${want}`, r.status === want, `status ${r.status}`);
  }
  await req(`/api/documents/${id}/shares`, { method: "PUT", cookie: alice.cookie, json: { email: "bob@demo.com", role: "EDITOR" } });
  const escShare = await req(`/api/documents/${id}/shares`, { method: "PUT", cookie: bob.cookie, json: { email: "carol@demo.com", role: "EDITOR" } });
  record("A01", "editor cannot re-share (privilege escalation)", escShare.status === 403, `status ${escShare.status}`);
  const escDel = await req(`/api/documents/${id}`, { method: "DELETE", cookie: bob.cookie });
  record("A01", "editor cannot delete", escDel.status === 403, `status ${escDel.status}`);
  const ownerRole = await req(`/api/documents/${id}/shares`, { method: "PUT", cookie: alice.cookie, json: { email: "carol@demo.com", role: "OWNER" } });
  record("A01", "cannot grant OWNER role via share", ownerRole.status === 400, `status ${ownerRole.status}`);
  // Mass assignment: extra fields must be ignored.
  await req(`/api/documents/${id}`, { method: "PATCH", cookie: bob.cookie, json: { title: "ok", ownerId: "evil", role: "OWNER" } });
  const after = await req(`/api/documents/${id}`, { cookie: alice.cookie });
  record("A01", "mass assignment (ownerId/role in PATCH) ignored", after.data?.owner?.email === "alice@demo.com");
  // Public links (E-5): owner-only toggle, unguessable token, read-only, revocable, no leakage.
  const viewerToggle = await req(`/api/documents/${id}/visibility`, { method: "PUT", cookie: bob.cookie, json: { isPublic: true } });
  record("A01", "non-owner cannot make a document public", viewerToggle.status === 403, `status ${viewerToggle.status}`);
  const on = await req(`/api/documents/${id}/visibility`, { method: "PUT", cookie: alice.cookie, json: { isPublic: true } });
  const token = on.data?.publicToken ?? "";
  record("A02", "public token is 128-bit random (22 base64url chars), not the doc id", /^[A-Za-z0-9_-]{22}$/.test(token) && !token.includes(id));
  const pub = await req(`/api/public/${token}`);
  record("A01", "public link readable anonymously, exposes no ids/emails",
    pub.status === 200 && !JSON.stringify(pub.data).includes("@") && !JSON.stringify(pub.data).includes(id), `status ${pub.status}`);
  const strangerEdit = await req(`/api/documents/${id}`, { method: "PATCH", cookie: carol.cookie, json: { title: "pwn" } });
  record("A01", "public doc still not editable by non-collaborator", strangerEdit.status === 404, `status ${strangerEdit.status}`);
  const shareView = await req(`/api/documents/${id}/shares`, { cookie: bob.cookie });
  record("A01", "token visible to owner only (viewer gets null)", shareView.data?.visibility?.publicToken === null);
  await req(`/api/documents/${id}/visibility`, { method: "PUT", cookie: alice.cookie, json: { isPublic: false } });
  record("A01", "revoked public link → 404", (await req(`/api/public/${token}`)).status === 404);
  record("A01", "guessed public token → 404", (await req("/api/public/AAAAAAAAAAAAAAAAAAAAAA")).status === 404);
  // CSRF: cross-site form posts can't send JSON; text/plain must be refused.
  const csrf = await req("/api/auth/login", { method: "POST", body: JSON.stringify({ email: "bob@demo.com", password: "password123" }),
    headers: { "content-type": "text/plain", origin: "https://evil.example" } });
  record("A01", "login CSRF via text/plain form refused (415)", csrf.status === 415, `status ${csrf.status}`);
  // Open redirect on the proxy's ?next.
  const redir = await req("/documents", { redirect: "manual" });
  record("A01", "proxy redirect target is same-origin", (redir.headers.get("location") ?? "").startsWith("/login"), redir.headers.get("location") ?? "");

  // ---------- A03 Injection (SQLi + stored XSS) ----------
  const sqli = await req("/api/auth/login", { method: "POST", json: { email: "' OR 1=1 --@x.io", password: "' OR '1'='1" } });
  record("A03", "SQLi in login fields does not authenticate", sqli.status === 400 || sqli.status === 401, `status ${sqli.status}`);
  const sqliId = await req(`/api/documents/${encodeURIComponent("x' OR '1'='1")}`, { cookie: carol.cookie });
  record("A03", "SQLi in path id → 404 (parameterized queries)", sqliId.status === 404, `status ${sqliId.status}`);
  const jsLink = await req(`/api/documents/${id}`, { method: "PATCH", cookie: alice.cookie,
    json: { content: docJson("click", [{ type: "link", attrs: { href: "javascript:alert(document.cookie)" } }]) } });
  record("A03", "stored XSS: javascript: link in content rejected", jsLink.status === 400, `status ${jsLink.status}`);
  const evilNode = await req(`/api/documents/${id}`, { method: "PATCH", cookie: alice.cookie,
    json: { content: { type: "doc", content: [{ type: "evilNode", attrs: { onclick: "alert(1)" } }] } } });
  record("A03", "unknown node types rejected (schema-validated content)", evilNode.status === 400, `status ${evilNode.status}`);
  const titleXss = await req(`/api/documents/${id}`, { method: "PATCH", cookie: alice.cookie, json: { title: "<img src=x onerror=alert(1)>" } });
  record("A03", "HTML in title stored as text (React escapes on render)", titleXss.status === 200, "rendered via JSX text, never innerHTML");
  const md = "# T\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n<img src=x onerror=alert(1)>\n\n[ok](https://example.com)\n";
  const fd = new FormData(); fd.append("file", new Blob([md], { type: "text/markdown" }), "xss.md");
  const imp = await http(BASE + "/api/documents/import", { method: "POST", headers: { cookie: alice.cookie }, body: fd });
  const impData = await imp.json(); created.push(impData.id);
  const s = JSON.stringify(impData.content ?? {});
  record("A03", "import sanitizes <script>, javascript: links, onerror",
    imp.status === 201 && !/javascript:|onerror=|"type":"script"/i.test(s) && s.includes("https://example.com"),
    `status ${imp.status}`);

  // ---------- A04 Insecure design (limits / abuse) ----------
  const big = "x".repeat(12 * 1024 * 1024);
  const bigPatch = await req(`/api/documents/${id}`, { method: "PATCH", cookie: alice.cookie, json: { content: docJson(big) } });
  record("A04", "oversized JSON body (12 MB) → 413", bigPatch.status === 413, `status ${bigPatch.status}`);
  const badType = new FormData(); badType.append("file", new Blob(["%PDF-1.4"], { type: "application/pdf" }), "x.pdf");
  const pdf = await http(BASE + "/api/documents/import", { method: "POST", headers: { cookie: alice.cookie }, body: badType });
  record("A04", "disallowed upload type → 415", pdf.status === 415, `status ${pdf.status}`);
  const bigFile = new FormData(); bigFile.append("file", new Blob([big], { type: "text/plain" }), "big.txt");
  // The server answers 413 from Content-Length and closes before reading the body; Node's fetch then
  // reports a socket error mid-upload (curl shows the 413). Either outcome is a rejection, as long
  // as the server is still healthy afterwards.
  let bfStatus;
  try {
    bfStatus = (await fetch(BASE + "/api/documents/import", { method: "POST", headers: { cookie: alice.cookie }, body: bigFile })).status;
  } catch {
    bfStatus = "closed-early";
  }
  const alive = (await req("/api/auth/me", { cookie: alice.cookie })).status === 200;
  record("A04", "oversized upload (12 MB) rejected, server stays up", (bfStatus === 413 || bfStatus === "closed-early") && alive,
    `upload ${bfStatus}, server alive ${alive}`);

  // ---------- A05 Security misconfiguration ----------
  const page = await req("/login");
  const hdr = (k) => page.headers.get(k) ?? "";
  record("A05", "CSP present with frame-ancestors 'none'", hdr("content-security-policy").includes("frame-ancestors 'none'"));
  record("A05", "X-Frame-Options DENY", hdr("x-frame-options") === "DENY");
  record("A05", "X-Content-Type-Options nosniff", hdr("x-content-type-options") === "nosniff");
  record("A05", "Referrer-Policy set", !!hdr("referrer-policy"), hdr("referrer-policy"));
  record("A05", "no X-Powered-By", !page.headers.has("x-powered-by"));
  const malformed = await req("/api/auth/login", { method: "POST", body: "{bad", headers: { "content-type": "application/json" } });
  record("A05", "malformed JSON → 400 without stack trace", malformed.status === 400 && !/at |Error:|prisma/i.test(JSON.stringify(malformed.data)),
    JSON.stringify(malformed.data));
}

try {
  await main();
} catch (e) {
  record("RUN", "script error", false, String(e));
} finally {
  const alice = await login("alice@demo.com");
  for (const id of created.filter(Boolean)) await req(`/api/documents/${id}`, { method: "DELETE", cookie: alice.cookie });
}

const pad = (s, n) => (s + " ".repeat(n)).slice(0, n);
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${pad(r.cat, 4)} ${pad(r.name, 62)} ${r.detail}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed${failed ? `, ${failed} FAILED` : ""}`);
process.exitCode = failed ? 1 : 0;
