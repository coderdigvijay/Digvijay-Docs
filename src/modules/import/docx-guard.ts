// JSZip is mammoth's own zip dependency (hoisted); using it here adds no new code to the bundle.
import JSZip from "jszip";
import { ApiError } from "@/lib/errors";
import { IMPORT_MAX_UNCOMPRESSED_BYTES } from "@/modules/documents/types";

const TOO_LARGE = "File expands to too much data to import";

// JSZip keeps the central-directory sizes on a private `_data` object (its own index.d.ts
// documents the shape but leaves it untyped), so read it defensively.
function declaredSize(entry: JSZip.JSZipObject): number {
  const data = (entry as unknown as { _data?: { uncompressedSize?: unknown } })._data;
  return typeof data?.uncompressedSize === "number" ? data.uncompressedSize : 0;
}

/** Inflates one entry as a stream, stopping as soon as `budget` bytes are exceeded. Returns bytes read. */
function inflateWithin(entry: JSZip.JSZipObject, budget: number): Promise<number> {
  return new Promise((resolve, reject) => {
    let total = 0;
    const stream = entry.nodeStream("nodebuffer");
    const onData = (chunk: Buffer) => {
      total += chunk.length;
      if (total <= budget) return;
      // Stop reading: once the stream's buffer fills, JSZip pauses the inflater, so the rest of
      // the bomb is never decompressed. The error listener stays attached on purpose - a late
      // JSZip error (e.g. "size mismatch" from a lying header) must not become an uncaught
      // exception that kills the server process.
      stream.removeListener("data", onData);
      stream.pause();
      reject(new ApiError("PAYLOAD_TOO_LARGE", TOO_LARGE));
    };
    stream.on("data", onData);
    stream.on("error", reject); // no-op if already rejected
    stream.on("end", () => resolve(total));
  });
}

/**
 * Zip-bomb guard for .docx (SEC-2). The upload limit only bounds the *compressed* size.
 * 1. Cheap check: the sizes the archive declares for its entries.
 * 2. Declared sizes can lie, so inflate every entry with a shared running budget and abort the
 *    moment the real total passes the limit; memory never holds more than one chunk at a time.
 */
export async function assertDocxWithinLimits(buffer: Buffer | Uint8Array): Promise<void> {
  const zip = await JSZip.loadAsync(buffer);
  const entries = Object.values(zip.files).filter((f) => !f.dir);

  const declared = entries.reduce((sum, e) => sum + declaredSize(e), 0);
  if (declared > IMPORT_MAX_UNCOMPRESSED_BYTES) throw new ApiError("PAYLOAD_TOO_LARGE", TOO_LARGE);

  let remaining = IMPORT_MAX_UNCOMPRESSED_BYTES;
  for (const entry of entries) remaining -= await inflateWithin(entry, remaining);
}
