import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { readJsonBody } from "@/lib/http";
import { requireUser } from "@/modules/auth/service";
import { patchDocumentSchema } from "@/modules/documents/schemas";
import { deleteDocument, getDocument, updateDocument } from "@/modules/documents/service";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrors(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  return NextResponse.json(await getDocument(user.id, id));
});

export const PATCH = withErrors(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const input = patchDocumentSchema.parse(await readJsonBody(req));
  return NextResponse.json(await updateDocument(user.id, id, input));
});

export const DELETE = withErrors(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  await deleteDocument(user.id, id);
  return new Response(null, { status: 204 });
});
