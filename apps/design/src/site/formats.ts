/** The formats a token copies in. Pure, and shared by the pages that render copy values and the script that copies. */

// The last three are an icon's: its markup, an SVG to paste, and its path data.
export const FORMATS = ["class", "variable", "value", "hex", "swift", "html", "svg", "path"] as const;
export type FormatId = (typeof FORMATS)[number];

/** What one token copies as. Every token has a class; the rest depend on its kind. */
export type Copies = { readonly class: string } & Partial<Record<Exclude<FormatId, "class">, string>>;

/** A page of colors shows Value as "OKLCH": the same choice under the name people look for. */
export const FORMAT_LABELS: Readonly<Record<FormatId, string>> = { class: "Class", variable: "Variable", value: "Value", hex: "Hex", swift: "Swift", html: "HTML", svg: "SVG", path: "Path" };

/** A stored choice as a format. An old name, an empty store and garbage all read as the default. */
export function readFormat(stored: unknown): FormatId {
  return FORMATS.find((format) => format === stored) ?? "class";
}

/** What a token copies in the chosen format, or as a class when it has no such format. */
export function pick(copies: Copies, format: FormatId): { readonly format: FormatId; readonly text: string } {
  const text = copies[format];
  return text === undefined ? { format: "class", text: copies.class } : { format, text };
}

/** The format after or before the current one among those a page offers. A choice the page lacks starts from an end. */
export function nextFormat(current: FormatId, offered: readonly FormatId[], step: 1 | -1): FormatId {
  const index = offered.indexOf(current);
  if (index < 0) return step === 1 ? offered[0] : offered[offered.length - 1];
  return offered[(index + step + offered.length) % offered.length];
}

/** What a screen reader hears after a copy. A long copy is named by its size, so the announcement stays short. */
export function copyMessage(result: "copied" | "failed", text: string): string {
  if (result === "failed") return "Copy failed. Select the text and copy it yourself.";
  const lines = text.split("\n").length;
  if (lines > 1) return `Copied ${lines} lines`;
  return text.length > 80 ? `Copied ${text.length} characters` : `Copied ${text}`;
}
