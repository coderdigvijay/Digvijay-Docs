import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { requireUser } from "@/modules/auth/service";

export const GET = withErrors(async () => NextResponse.json({ user: await requireUser() }));
