import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { readJsonBody } from "@/lib/http";
import { requireUser } from "@/modules/auth/service";
import { createDocumentSchema } from "@/modules/documents/schemas";
import { createDocument, listDocuments } from "@/modules/documents/service";

export const GET = withErrors(async () => {
  const user = await requireUser();
  return NextResponse.json(await listDocuments(user.id));
});

export const POST = withErrors(async (req: Request) => {
  const user = await requireUser();
  // The body is optional: an empty POST creates an "Untitled document".
  const input = createDocumentSchema.parse(await readJsonBody(req, { allowEmpty: true }));
  return NextResponse.json(await createDocument(user.id, input), { status: 201 });
});
