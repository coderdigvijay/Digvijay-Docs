import type { Metadata } from "next";
import { DocumentEditorPage } from "@/components/editor/DocumentEditorPage";

export const metadata: Metadata = { title: "Document" };

// Server shell; the document itself is loaded client-side with the session cookie
// (the API is the single authorization point — 404 when the user has no access).
export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DocumentEditorPage id={id} />;
}
