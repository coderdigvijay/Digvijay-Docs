import { withErrors } from "@/lib/errors";
import { requireUser } from "@/modules/auth/service";
import { revokeShare } from "@/modules/documents/service";

type Ctx = { params: Promise<{ id: string; userId: string }> };

export const DELETE = withErrors(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id, userId } = await params;
  await revokeShare(user.id, id, userId);
  return new Response(null, { status: 204 });
});
