// Pure dashboard filter/sort logic (E-3). Kept framework-free so it is unit-testable in node.

export type DocSort = "updated" | "title";

export const SORT_LABEL: Record<DocSort, string> = {
  updated: "Last edited",
  title: "Title A–Z",
};

type Filterable = { title: string; preview?: string };

/** Case-insensitive match of `query` against title and preview; blank query keeps everything. */
export function filterDocuments<T extends Filterable>(
  docs: T[],
  query: string,
): T[] {
  const q = query.trim().toLocaleLowerCase();
  if (!q) return docs;
  return docs.filter(
    (d) =>
      d.title.toLocaleLowerCase().includes(q) ||
      (d.preview ?? "").toLocaleLowerCase().includes(q),
  );
}

const collator = new Intl.Collator(undefined, {
  sensitivity: "base",
  numeric: true,
});

/**
 * "updated" keeps API order (already most-recent-first). "title" sorts A–Z; an empty title sorts
 * as `fallbackTitle`, matching what the row displays. Never mutates the input.
 */
export function sortDocuments<T extends Filterable>(
  docs: T[],
  sort: DocSort,
  fallbackTitle = "",
): T[] {
  if (sort === "updated") return docs;
  return [...docs].sort((a, b) =>
    collator.compare(a.title || fallbackTitle, b.title || fallbackTitle),
  );
}

export function applyDocumentView<T extends Filterable>(
  docs: T[],
  query: string,
  sort: DocSort,
  fallbackTitle = "",
): T[] {
  return sortDocuments(filterDocuments(docs, query), sort, fallbackTitle);
}
