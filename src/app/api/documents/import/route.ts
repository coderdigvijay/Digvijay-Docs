import { NextResponse } from "next/server";
import { ApiError, withErrors } from "@/lib/errors";
import { requireUser } from "@/modules/auth/service";
import { createDocument } from "@/modules/documents/service";
import { importFile } from "@/modules/import";
import { readBodyCapped } from "@/lib/http";
import { IMPORT_MAX_BYTES } from "@/modules/documents/types";

// The file limit plus room for the multipart boundaries and part headers.
const IMPORT_BODY_MAX_BYTES = IMPORT_MAX_BYTES + 64 * 1024;

export const POST = withErrors(async (req: Request) => {
  const user = await requireUser();
  // Read with a byte cap first (SEC-3), then let the platform parse the bounded copy.
  const body = await readBodyCapped(req, IMPORT_BODY_MAX_BYTES);
  const bounded = new Request(req.url, {
    method: "POST",
    headers: { "content-type": req.headers.get("content-type") ?? "" },
    body,
  });
  const form = await bounded.formData().catch(() => {
    throw new ApiError("VALIDATION_ERROR", "Upload a file as multipart/form-data");
  });
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError("VALIDATION_ERROR", "Choose a file to import");
  const { title, content } = await importFile(file);
  return NextResponse.json(await createDocument(user.id, { title, content }), { status: 201 });
});
