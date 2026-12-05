import { describe, expect, it } from "vitest";
import { isSafeHref, isValidEditorContent, patchDocumentSchema } from "./schemas";

const formatted = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Title" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "bold ", marks: [{ type: "bold" }] },
        { type: "text", text: "link", marks: [{ type: "link", attrs: { href: "https://example.com" } }] },
      ],
    },
    {
      type: "bulletList",
      content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "item" }] }] }],
    },
  ],
};

const withLink = (href: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href } }] }] }],
});

describe("document content validation (SEC-5)", () => {
  it("accepts a normal formatted document and an empty one", () => {
    expect(isValidEditorContent(formatted)).toBe(true);
    expect(isValidEditorContent({ type: "doc", content: [{ type: "paragraph" }] })).toBe(true);
    expect(patchDocumentSchema.safeParse({ content: formatted }).success).toBe(true);
  });

  it("rejects unknown nodes and marks", () => {
    expect(isValidEditorContent({ type: "doc", content: [{ type: "iframe" }] })).toBe(false);
    expect(
      isValidEditorContent({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "evil" }] }] }] }),
    ).toBe(false);
  });

  it("rejects structurally invalid content (text directly under doc)", () => {
    expect(isValidEditorContent({ type: "doc", content: [{ type: "text", text: "x" }] })).toBe(false);
  });

  it("rejects javascript: links, including obfuscated ones", () => {
    expect(isValidEditorContent(withLink("javascript:alert(1)"))).toBe(false);
    expect(isValidEditorContent(withLink(" JaVa\tScRiPt:alert(1)"))).toBe(false);
    expect(isValidEditorContent(withLink("data:text/html,hi"))).toBe(false);
    const res = patchDocumentSchema.safeParse({ content: withLink("javascript:alert(1)") });
    expect(res.success).toBe(false);
    expect(res.error?.issues[0]?.message).toBe("Document content is not valid");
  });

  it("allows http(s), mailto and relative hrefs", () => {
    for (const href of ["https://a.com", "http://a.com", "mailto:a@b.com", "/docs/1", "#top"]) {
      expect(isSafeHref(href)).toBe(true);
    }
  });
});
