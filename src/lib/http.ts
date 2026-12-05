import { ApiError } from "@/lib/errors";
import { CONTENT_MAX_BYTES } from "@/modules/documents/types";

/** JSON bodies carry at most one document's content plus a title; 64 KB headroom for the envelope. */
export const JSON_BODY_MAX_BYTES = CONTENT_MAX_BYTES + 64 * 1024;

const TOO_LARGE = "Request body is too large";

/**
 * Reads the request body but never buffers more than `maxBytes` (SEC-3).
 * Content-Length is only a fast path: a missing (chunked) or lying header is still caught by the
 * streaming cap, which cancels the upload as soon as it is exceeded.
 */
export async function readBodyCapped(req: Request, maxBytes: number): Promise<Uint8Array<ArrayBuffer>> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) throw new ApiError("PAYLOAD_TOO_LARGE", TOO_LARGE);
  if (!req.body) return new Uint8Array(0);

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new ApiError("PAYLOAD_TOO_LARGE", TOO_LARGE);
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function isJsonContentType(value: string | null): boolean {
  // Allows parameters such as "; charset=utf-8".
  return value?.split(";")[0].trim().toLowerCase() === "application/json";
}

/**
 * Size-capped JSON body reader shared by every JSON route.
 * Requiring `application/json` blocks cross-site "simple" form posts (text/plain, urlencoded,
 * multipart), which browsers send without a CORS preflight — login CSRF (SEC-4).
 * `allowEmpty` lets bodyless requests (no Content-Type at all) through as `{}`; any body that
 * IS sent must still be JSON.
 */
export async function readJsonBody(
  req: Request,
  { maxBytes = JSON_BODY_MAX_BYTES, allowEmpty = false }: { maxBytes?: number; allowEmpty?: boolean } = {},
): Promise<unknown> {
  const contentType = req.headers.get("content-type");
  if (contentType !== null && !isJsonContentType(contentType)) {
    throw new ApiError("UNSUPPORTED_MEDIA_TYPE", "Content-Type must be application/json");
  }
  const text = new TextDecoder("utf-8").decode(await readBodyCapped(req, maxBytes));
  if (!text.trim()) {
    if (allowEmpty) return {};
    if (contentType === null) throw new ApiError("UNSUPPORTED_MEDIA_TYPE", "Content-Type must be application/json");
    throw new ApiError("VALIDATION_ERROR", "Request body must be valid JSON");
  }
  if (contentType === null) throw new ApiError("UNSUPPORTED_MEDIA_TYPE", "Content-Type must be application/json");
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError("VALIDATION_ERROR", "Request body must be valid JSON");
  }
}
