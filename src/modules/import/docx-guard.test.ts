import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { IMPORT_MAX_UNCOMPRESSED_BYTES } from "@/modules/documents/types";
import { assertDocxWithinLimits } from "./docx-guard";

// Zeros compress ~1000:1, so a bomb over the limit is only a few KB on disk.
async function zipWith(entries: Record<string, Uint8Array | string>): Promise<Buffer> {
  const zip = new JSZip();
  for (const [name, data] of Object.entries(entries)) zip.file(name, data);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 9 } });
}

/** Rewrites the uncompressed-size fields (local + central headers) so the archive lies about them. */
function forgeDeclaredSizes(buf: Buffer, size: number): Buffer {
  const out = Buffer.from(buf);
  for (let i = 0; i < out.length - 4; i++) {
    const sig = out.readUInt32LE(i);
    if (sig === 0x04034b50) out.writeUInt32LE(size, i + 22);
    if (sig === 0x02014b50) out.writeUInt32LE(size, i + 24);
  }
  return out;
}

describe("assertDocxWithinLimits (zip-bomb guard)", () => {
  it("accepts a small, honest archive", async () => {
    const buf = await zipWith({ "word/document.xml": "<w:document/>", "[Content_Types].xml": "<Types/>" });
    await expect(assertDocxWithinLimits(buf)).resolves.toBeUndefined();
  });

  it("rejects an archive whose declared uncompressed size exceeds the limit", async () => {
    const bomb = await zipWith({ "word/document.xml": new Uint8Array(IMPORT_MAX_UNCOMPRESSED_BYTES + 1024) });
    expect(bomb.length).toBeLessThan(200 * 1024);
    await expect(assertDocxWithinLimits(bomb)).rejects.toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
  });

  it("rejects a bomb that lies about its size, by counting real inflated bytes", async () => {
    const bomb = await zipWith({ "word/document.xml": new Uint8Array(IMPORT_MAX_UNCOMPRESSED_BYTES + 1024) });
    const liar = forgeDeclaredSizes(bomb, 100);
    await expect(assertDocxWithinLimits(liar)).rejects.toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
  });
});
