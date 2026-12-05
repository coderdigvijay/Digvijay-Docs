import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { readJsonBody } from "@/lib/http";
import { requireUser } from "@/modules/auth/service";
import { setVisibility } from "@/modules/documents/public-links";
import { visibilitySchema } from "@/modules/documents/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = withErrors(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const { isPublic } = visibilitySchema.parse(await readJsonBody(req));
  return NextResponse.json(await setVisibility(user.id, id, isPublic));
});
