import { describe, expect, it } from "vitest";
import { extractPreview } from "./preview";
import { PREVIEW_MAX_CHARS } from "./types";

const p = (...content: object[]) => ({ type: "paragraph", content });
const t = (text: string) => ({ type: "text", text });

describe("extractPreview", () => {
  it("joins blocks with spaces and collapses whitespace", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 1 }, content: [t("Title")] },
        p(t("Hello "), { type: "text", text: "bold", marks: [{ type: "bold" }] }, t("  world")),
        { type: "bulletList", content: [{ type: "listItem", content: [p(t("item\none"))] }] },
        p(t("a"), { type: "hardBreak" }, t("b")),
      ],
    };
    expect(extractPreview(doc)).toBe("Title Hello bold world item one a b");
  });

  it("returns empty string for empty or malformed content", () => {
    expect(extractPreview({ type: "doc", content: [{ type: "paragraph" }] })).toBe("");
    expect(extractPreview(null)).toBe("");
    expect(extractPreview("nope")).toBe("");
  });

  it("truncates to PREVIEW_MAX_CHARS", () => {
    const out = extractPreview({ type: "doc", content: [p(t("x".repeat(500)))] });
    expect(out).toHaveLength(PREVIEW_MAX_CHARS);
  });
});
