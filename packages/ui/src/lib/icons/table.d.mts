/** The types of table.mjs, which is plain JavaScript so that every tool reads it as it is. */

/** A drawing on a square grid `box` units wide. */
export interface Drawing {
  box: number;
  paths: string[];
}

export interface Tables {
  /** Each Phosphor icon's bold, regular and fill cuts, on a 256 grid. */
  phosphor: Record<string, [bold: string[], regular: string[], fill: string[]]>;
  /** Bruhs' own drawings: for each name, the sizes it was drawn at ("16", "20", "24", and "fill-16" and so on), each on a grid of its own size. */
  bruhs: Record<string, Record<string, string[]>>;
  /** The core list: each icon an app uses, with its SF Symbol. */
  core: Record<string, string>;
}

/** Every icon's name, from either table, sorted. */
export function namesOf(tables: Pick<Tables, "phosphor" | "bruhs">): string[];
/** Every icon that has a fill cut: each of Phosphor's, and any of Bruhs' own that was drawn one. */
export function fillNamesOf(tables: Pick<Tables, "phosphor" | "bruhs">): string[];
/** An icon's drawing at a size: Bruhs' own where it has one, otherwise Phosphor's bold at 16, regular above, and fill when asked. */
export function drawingOf(tables: Pick<Tables, "phosphor" | "bruhs">, name: string, size?: 16 | 20 | 24, fill?: boolean): Drawing | undefined;
/** A drawing as an SVG document, with no fill named. */
export function svgOf(drawing: Drawing): string;
/** An SVG document as a CSS `url()` of a data URL, for a mask. */
export function dataUrl(svg: string): string;
