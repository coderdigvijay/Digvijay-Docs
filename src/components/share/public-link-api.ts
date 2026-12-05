// Typed client calls for public links (E-5). Kept next to the share UI because
// src/components/editor/document-api.ts is owned by another stream; merge into it if ownership allows.
import { apiFetch } from "@/lib/api-client";
import type { PublicDoc, Visibility } from "@/modules/documents/types";

export function setVisibility(id: string, isPublic: boolean) {
  return apiFetch<Visibility>(`/api/documents/${encodeURIComponent(id)}/visibility`, {
    method: "PUT",
    body: JSON.stringify({ isPublic }),
  });
}

/** No auth needed: the token itself is the capability. 404 for unknown or revoked tokens. */
export function getPublicDocument(token: string) {
  return apiFetch<PublicDoc>(`/api/public/${encodeURIComponent(token)}`);
}
