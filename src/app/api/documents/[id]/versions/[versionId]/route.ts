import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { requireUser } from "@/modules/auth/service";
import { getVersion } from "@/modules/versions/service";

type Ctx = { params: Promise<{ id: string; versionId: string }> };

export const GET = withErrors(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id, versionId } = await params;
  return NextResponse.json(await getVersion(user.id, id, versionId));
});
