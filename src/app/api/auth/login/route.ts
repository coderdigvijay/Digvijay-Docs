import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { readJsonBody } from "@/lib/http";
import { loginSchema } from "@/modules/auth/schemas";
import { login, startSession } from "@/modules/auth/service";

export const POST = withErrors(async (req: Request) => {
  const user = await login(loginSchema.parse(await readJsonBody(req)));
  await startSession(user.id);
  return NextResponse.json({ user });
});
