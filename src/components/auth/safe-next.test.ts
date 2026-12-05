import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safe-next";

describe("safeNextPath (open-redirect guard, SEC-1)", () => {
  it.each(["/documents", "/documents/abc?x=1#h", "/"])("keeps same-origin path %j", (p) => {
    expect(safeNextPath(p)).toBe(p);
  });

  it.each([
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r/evil.example",
    "https://evil.example",
    "javascript:alert(1)",
    "documents",
    "",
  ])("rejects %j", (p) => {
    expect(safeNextPath(p)).toBe("/documents");
  });

  it("handles missing and array values", () => {
    expect(safeNextPath(undefined)).toBe("/documents");
    expect(safeNextPath(["/documents/x", "//evil"])).toBe("/documents/x");
  });
});
