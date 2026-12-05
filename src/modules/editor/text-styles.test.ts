import { describe, expect, it } from "vitest";
import { isValidEditorContent } from "@/modules/documents/schemas";
import { sanitizeTextStyles } from "./text-styles";

const docWith = (attrs: Record<string, unknown>) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "hi", marks: [{ type: "textStyle", attrs }] }] }],
});

describe("text colour/size palette", () => {
  it("accepts palette colour and size", () => {
    expect(isValidEditorContent(docWith({ color: "#dc2626", fontSize: "20px" }))).toBe(true);
  });
  it("rejects off-palette colour, size and CSS injection attempts", () => {
    expect(isValidEditorContent(docWith({ color: "#123456" }))).toBe(false);
    expect(isValidEditorContent(docWith({ fontSize: "300px" }))).toBe(false);
    expect(isValidEditorContent(docWith({ color: "red; background:url(https://evil.example/x)" }))).toBe(false);
  });
  it("sanitizes imported styles down to the palette", () => {
    const out = sanitizeTextStyles(docWith({ color: "#123456", fontSize: "20px" }));
    expect(isValidEditorContent(out)).toBe(true);
    expect(out.content?.[0].content?.[0].marks?.[0].attrs).toEqual({ color: null, fontSize: "20px" });
    const dropped = sanitizeTextStyles(docWith({ color: "#123456" }));
    expect(dropped.content?.[0].content?.[0].marks).toEqual([]);
  });
  it("allow-lists alignment and accepts highlight + task lists", () => {
    const para = (textAlign: unknown) => ({ type: "doc", content: [{ type: "paragraph", attrs: { textAlign }, content: [{ type: "text", text: "x" }] }] });
    expect(isValidEditorContent(para("center"))).toBe(true);
    expect(isValidEditorContent(para("center; color:red"))).toBe(false);
    expect(isValidEditorContent(sanitizeTextStyles(para("justify; x")))).toBe(true);
    expect(isValidEditorContent({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "hi", marks: [{ type: "highlight" }] }] }] })).toBe(true);
    expect(isValidEditorContent({ type: "doc", content: [{ type: "taskList", content: [{ type: "taskItem", attrs: { checked: true }, content: [{ type: "paragraph", content: [{ type: "text", text: "done" }] }] }] }] })).toBe(true);
  });
});
