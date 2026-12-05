import { NextResponse } from "next/server";
import { ZodError } from "zod";

// Codes and statuses mirror docs/engineering/API_CONTRACTS.md §Conventions.
const STATUS = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof STATUS;

export class ApiError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
  get status() {
    return STATUS[this.code];
  }
}

export function errorResponse(code: ErrorCode, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, ...(details ? { details } : {}) } }, { status: STATUS[code] });
}

/** Wraps a route handler so thrown ApiError/ZodError become the standard error body. */
export function withErrors<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (err) {
      if (err instanceof ApiError) return errorResponse(err.code, err.message, err.details);
      if (err instanceof ZodError) {
        return errorResponse("VALIDATION_ERROR", err.issues[0]?.message ?? "Invalid request", err.flatten().fieldErrors);
      }
      // Never leak internals to the client; keep the detail in server logs.
      console.error(err);
      return errorResponse("INTERNAL", "Something went wrong");
    }
  };
}
