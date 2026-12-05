import { NextResponse } from "next/server";
import { withErrors } from "@/lib/errors";
import { getPublicDocument } from "@/modules/documents/public-links";

type Ctx = { params: Promise<{ token: string }> };

// Intentionally unauthenticated: possession of the unguessable token IS the permission (E-5).
export const GET = withErrors(async (_req: Request, { params }: Ctx) => {
  const { token } = await params;
  return NextResponse.json(await getPublicDocument(token), {
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
});
