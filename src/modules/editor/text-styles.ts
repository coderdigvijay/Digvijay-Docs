import type { JSONContent } from "@tiptap/core";

/**
 * Text colour and size are a CURATED palette, enforced on the server, for three reasons:
 * - the stored value lands in a `style` attribute, so free-form input would be a CSS-injection path;
 * - mid-tone colours stay readable on both the light and dark page;
 * - documents stay visually consistent.
 * These are document *content* values (like bold), not UI theme tokens, so they live here and not
 * in globals.css. `null` = the default (no inline style).
 */
export const TEXT_COLORS = [
  { label: "Default", value: null },
  { label: "Gray", value: "#6b7280" },
  { label: "Red", value: "#dc2626" },
  { label: "Orange", value: "#ea580c" },
  { label: "Green", value: "#16a34a" },
  { label: "Blue", value: "#2563eb" },
  { label: "Purple", value: "#9333ea" },
] as const;

export const FONT_SIZES = [
  { label: "Small", value: "14px" },
  { label: "Normal", value: null },
  { label: "Large", value: "20px" },
  { label: "Huge", value: "28px" },
] as const;

/** Paragraph/heading alignment values (also rendered into a style attribute, so allow-listed). */
export const TEXT_ALIGNMENTS = ["left", "center", "right"] as const;
const ALLOWED_ALIGN = new Set<string>(TEXT_ALIGNMENTS);
export const isAllowedAlignment = (v: unknown) => v == null || (typeof v === "string" && ALLOWED_ALIGN.has(v));

const ALLOWED_COLORS = new Set<string>(TEXT_COLORS.flatMap((c) => (c.value ? [c.value] : [])));
const ALLOWED_SIZES = new Set<string>(FONT_SIZES.flatMap((s) => (s.value ? [s.value] : [])));

const normalize = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : v);

/** True when a textStyle mark's attributes are all within the palette (or unset). */
export function isAllowedTextStyle(attrs: Record<string, unknown> | undefined): boolean {
  const color = normalize(attrs?.color);
  const fontSize = normalize(attrs?.fontSize);
  return (color == null || ALLOWED_COLORS.has(color as string)) && (fontSize == null || ALLOWED_SIZES.has(fontSize as string));
}

/**
 * Drops off-palette colour/size from imported content (e.g. inline styles in .md HTML or .docx).
 * Without this, an imported doc would load fine but every later autosave would fail validation.
 */
export function sanitizeTextStyles(node: JSONContent): JSONContent {
  const marks = node.marks
    ?.map((mark) => {
      if (mark.type !== "textStyle") return mark;
      const color = normalize(mark.attrs?.color);
      const fontSize = normalize(mark.attrs?.fontSize);
      const attrs = {
        color: typeof color === "string" && ALLOWED_COLORS.has(color) ? color : null,
        fontSize: typeof fontSize === "string" && ALLOWED_SIZES.has(fontSize) ? fontSize : null,
      };
      return attrs.color || attrs.fontSize ? { ...mark, attrs } : null;
    })
    .filter((m): m is NonNullable<typeof m> => m !== null);
  const attrs =
    node.attrs && "textAlign" in node.attrs && !isAllowedAlignment(node.attrs.textAlign)
      ? { ...node.attrs, textAlign: null }
      : node.attrs;
  return {
    ...node,
    ...(attrs ? { attrs } : {}),
    ...(node.marks ? { marks } : {}),
    ...(node.content ? { content: node.content.map(sanitizeTextStyles) } : {}),
  };
}
