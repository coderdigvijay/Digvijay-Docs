import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { readJsonBody } from "@/lib/http";
import { requireUser } from "@/modules/auth/service";
import { shareSchema } from "@/modules/documents/schemas";
import { listShares, upsertShare } from "@/modules/documents/service";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrors(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  return NextResponse.json(await listShares(user.id, id));
});

export const PUT = withErrors(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const input = shareSchema.parse(await readJsonBody(req));
  return NextResponse.json(await upsertShare(user.id, id, input));
});
