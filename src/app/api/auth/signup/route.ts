import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { readJsonBody } from "@/lib/http";
import { signupSchema } from "@/modules/auth/schemas";
import { signup, startSession } from "@/modules/auth/service";

export const POST = withErrors(async (req: Request) => {
  const user = await signup(signupSchema.parse(await readJsonBody(req)));
  await startSession(user.id);
  return NextResponse.json({ user }, { status: 201 });
});
