import type { Metadata } from "next";
import { PublicDocumentPage } from "@/components/viewer/PublicDocumentPage";

// Public links must never be indexed: the token is the only secret protecting the document.
export const metadata: Metadata = { title: "Shared document", robots: { index: false, follow: false } };

// Server shell outside /documents (no signed-in layout). The doc is fetched client-side from
// GET /api/public/:token, which is the single authorization point (404 for unknown/revoked tokens).
export default async function PublicDocPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PublicDocumentPage token={token} />;
}
