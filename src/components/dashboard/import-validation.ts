import {
  IMPORT_ACCEPT,
  IMPORT_MAX_BYTES,
  IMPORT_TYPES_LABEL,
} from "@/modules/documents/types";

/**
 * Client-side pre-check so users get instant feedback; the server re-validates (415/413) and is
 * the authority. Returns an error message, or null if the file looks acceptable.
 */
export function validateImportFile(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!IMPORT_ACCEPT.some((ext) => name.endsWith(ext))) {
    return `Only ${IMPORT_TYPES_LABEL} are supported`;
  }
  if (file.size > IMPORT_MAX_BYTES) {
    return `File is too large (max ${IMPORT_MAX_BYTES / (1024 * 1024)} MB)`;
  }
  if (file.size === 0) return "File is empty";
  return null;
}
