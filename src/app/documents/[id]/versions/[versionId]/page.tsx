import type { Metadata } from "next";
import { VersionViewPage } from "@/components/viewer/VersionViewPage";

export const metadata: Metadata = { title: "Version" };

// Read-only snapshot, opened in a new tab from the History panel (E-7). Authorization is the API's.
export default async function VersionPage({ params }: { params: Promise<{ id: string; versionId: string }> }) {
  const { id, versionId } = await params;
  return <VersionViewPage documentId={id} versionId={versionId} />;
}
