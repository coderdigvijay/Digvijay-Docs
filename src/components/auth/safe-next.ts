const PROBE_ORIGIN = "http://same-origin.invalid";

/**
 * Only same-origin paths are honoured as a post-login redirect target, so `?next=` can't turn
 * login into an open redirect. Prefix checks alone are not enough: URL parsing strips tabs and
 * newlines, so "/\t/evil.example" passes a "starts with / but not //" test yet resolves to
 * http://evil.example/ (SEC-1). Resolving against a probe origin and comparing origins handles
 * every such trick.
 */
export function safeNextPath(next: string | string[] | undefined, fallback = "/documents"): string {
  const value = Array.isArray(next) ? next[0] : next;
  // Control characters and backslashes never appear in our own paths.
  if (!value || !value.startsWith("/") || /[\x00-\x1f\\]/.test(value)) return fallback;
  try {
    const url = new URL(value, PROBE_ORIGIN);
    if (url.origin !== PROBE_ORIGIN) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
