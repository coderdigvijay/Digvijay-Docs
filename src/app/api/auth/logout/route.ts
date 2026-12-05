import { withErrors } from "@/lib/errors";
import { endSession } from "@/modules/auth/service";

export const POST = withErrors(async () => {
  await endSession();
  return new Response(null, { status: 204 });
});
