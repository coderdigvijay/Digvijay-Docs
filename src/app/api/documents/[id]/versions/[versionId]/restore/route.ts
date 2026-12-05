import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { requireUser } from "@/modules/auth/service";
import { restoreVersion } from "@/modules/versions/service";

type Ctx = { params: Promise<{ id: string; versionId: string }> };

export const POST = withErrors(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id, versionId } = await params;
  return NextResponse.json(await restoreVersion(user.id, id, versionId));
});
