import { describe, expect, it } from "vitest";
import {
  applyDocumentView,
  filterDocuments,
  sortDocuments,
} from "./filter-documents";

const docs = [
  { id: "1", title: "Roadmap 2027", preview: "Quarterly goals and milestones" },
  { id: "2", title: "beta notes", preview: "" },
  { id: "3", title: "", preview: "Groceries: apples, ROADS salt" },
  { id: "4", title: "Alpha plan", preview: "Launch checklist" },
];

describe("filterDocuments", () => {
  it("returns the same list for a blank or whitespace query", () => {
    expect(filterDocuments(docs, "")).toBe(docs);
    expect(filterDocuments(docs, "   ")).toBe(docs);
  });

  it("matches title case-insensitively", () => {
    expect(filterDocuments(docs, "BETA").map((d) => d.id)).toEqual(["2"]);
  });

  it("matches preview text and trims the query", () => {
    expect(filterDocuments(docs, "  milestones ").map((d) => d.id)).toEqual([
      "1",
    ]);
  });

  it("matches across title and preview", () => {
    expect(filterDocuments(docs, "road").map((d) => d.id)).toEqual(["1", "3"]);
  });

  it("returns empty when nothing matches", () => {
    expect(filterDocuments(docs, "zzz")).toEqual([]);
  });

  it("tolerates a missing preview", () => {
    expect(filterDocuments([{ title: "x" }], "y")).toEqual([]);
  });
});

describe("sortDocuments", () => {
  it("keeps API order for 'updated'", () => {
    expect(sortDocuments(docs, "updated")).toBe(docs);
  });

  it("sorts A–Z case-insensitively using the fallback for empty titles, without mutating", () => {
    const sorted = sortDocuments(docs, "title", "Untitled document");
    expect(sorted.map((d) => d.id)).toEqual(["4", "2", "1", "3"]);
    expect(docs.map((d) => d.id)).toEqual(["1", "2", "3", "4"]);
  });
});

describe("applyDocumentView", () => {
  it("filters then sorts", () => {
    expect(
      applyDocumentView(docs, "a", "title", "Untitled document").map(
        (d) => d.id,
      ),
    ).toEqual(["4", "2", "1", "3"]);
    expect(applyDocumentView(docs, "plan", "title").map((d) => d.id)).toEqual([
      "4",
    ]);
  });
});
