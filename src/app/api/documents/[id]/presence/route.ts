import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { requireUser } from "@/modules/auth/service";
import { heartbeat } from "@/modules/presence/service";

type Ctx = { params: Promise<{ id: string }> };

// Bodyless heartbeat: nothing is read from the request, so no body or Content-Type is required.
export const POST = withErrors(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  return NextResponse.json(await heartbeat(user.id, id));
});
