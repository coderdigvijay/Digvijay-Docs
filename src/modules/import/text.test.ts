import { describe, expect, it } from "vitest";
import { escapeHtml, titleFromFilename } from "./text";

describe("import text helpers", () => {
  it("escapes HTML so .txt content is never interpreted as markup", () => {
    expect(escapeHtml(`<script>alert("x")</script> & co`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; co",
    );
  });

  it("derives the title from the filename without extension", () => {
    expect(titleFromFilename("Meeting notes.md")).toBe("Meeting notes");
    expect(titleFromFilename("C:\\fake\\path\\report.v2.docx")).toBe("report.v2");
    expect(titleFromFilename(".txt")).toBe(".txt");
    expect(titleFromFilename("   .md")).toBe("Untitled document");
  });
});
