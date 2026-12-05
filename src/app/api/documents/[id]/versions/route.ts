import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { requireUser } from "@/modules/auth/service";
import { listVersions, saveVersion } from "@/modules/versions/service";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrors(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  return NextResponse.json({ versions: await listVersions(user.id, id) });
});

// No body: a version is always a snapshot of the document's current server-side state.
export const POST = withErrors(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  return NextResponse.json(await saveVersion(user.id, id), { status: 201 });
});
