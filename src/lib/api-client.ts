// The single typed fetch helper for all client-side API calls (see docs/engineering/API_CONTRACTS.md).
import type { ApiErrorBody } from "@/modules/documents/types";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null || !("error" in value)) return false;
  const err = (value as { error: unknown }).error;
  return typeof err === "object" && err !== null && "code" in err && "message" in err;
}

/** Zod fieldErrors from a 400 response, e.g. `{ email: ["Invalid email"] }`. */
export function getFieldErrors(error: unknown): Record<string, string[]> {
  if (!(error instanceof ApiClientError)) return {};
  const d = error.details;
  if (typeof d !== "object" || d === null) return {};
  return d as Record<string, string[]>;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  // FormData needs the browser-generated multipart boundary, so never set Content-Type for it.
  if (init.body !== undefined && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");

  let res: Response;
  try {
    res = await fetch(path, { ...init, headers, credentials: "same-origin" });
  } catch {
    throw new ApiClientError(0, "NETWORK_ERROR", "Network error. Check your connection and try again.");
  }

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let data: unknown = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = undefined;
    }
  }

  if (!res.ok) {
    if (isApiErrorBody(data)) {
      throw new ApiClientError(res.status, data.error.code, data.error.message, data.error.details);
    }
    throw new ApiClientError(res.status, "HTTP_ERROR", `Request failed (${res.status}).`);
  }
  return data as T;
}

/** User-facing message for any thrown value: the API's own message when there is one. */
export function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiClientError ? err.message : fallback;
}
