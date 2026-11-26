/**
 * What the site knows of icons: the class that writes one, what one copies as, and how a drawn icon is read back.
 * Pure, and shared by the Icons page, search and the script that draws the icons the page fetches.
 */
import type { Copies } from "./formats.ts";

export type IconSize = 16 | 20 | 24;
export const ICON_SIZES: readonly IconSize[] = [16, 20, 24];

/** A drawing on a square grid `box` units wide. */
export interface Drawing {
  readonly box: number;
  readonly paths: readonly string[];
}

/** Each icon's bold, regular and fill cuts, as the theme's table holds them. */
export type IconTable = Readonly<Record<string, readonly [readonly string[], readonly string[], readonly string[]]>>;

/** The class that writes an icon at a size. 16 is the class alone. */
export function iconClass(name: string, size: IconSize = 16): string {
  return size === 16 ? `icon-${name}` : `icon-${name}/${size}`;
}

/** A drawing as an SVG to paste: sized, and filled with the color of the text around it. */
export function iconSvg(drawing: Drawing, size: IconSize): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${drawing.box} ${drawing.box}" width="${size}" height="${size}" fill="currentColor">${drawing.paths.map((d) => `<path d="${d}"/>`).join("")}</svg>`;
}

/**
 * What an icon copies as in each format. `drawing` is what is drawn at that size, when it is to hand: without it the
 * icon copies as its class and its markup. `symbol` is its SF Symbol, which only a core icon has.
 */
export function iconCopies(name: string, size: IconSize, drawing: Drawing | undefined, symbol?: string): Copies {
  const written = iconClass(name, size);
  return {
    class: written,
    html: `<span class="${written}"></span>`,
    // Path data for several paths is one string: a `d` may hold as many subpaths as it likes.
    ...(drawing ? { svg: iconSvg(drawing, size), path: drawing.paths.join(" ") } : {}),
    ...(symbol ? { swift: symbol } : {}),
  };
}

/**
 * The drawing a mask was made from: the mask as the theme writes it, or as a browser hands a computed `mask-image`
 * back. Undefined for no mask, and for one that is no drawing of ours. It is how the page copies what it shows: the
 * icon on the screen is the source, at whatever size was chosen.
 */
export function readMask(mask: string): Drawing | undefined {
  const encoded = mask.match(/^url\(["']?data:image\/svg\+xml,(.*?)["']?\)/)?.[1];
  if (!encoded) return undefined;
  let svg: string;
  try {
    svg = decodeURIComponent(encoded);
  } catch {
    return undefined;
  }
  const box = Number(svg.match(/viewBox=["']0 0 (\d+) \d+["']/)?.[1]);
  const paths = [...svg.matchAll(/<path d=["']([^"']+)["']\/>/g)].map((match) => match[1]);
  return box > 0 && paths.length > 0 ? { box, paths } : undefined;
}

/** The core icons' rows of the table: what the page needs to draw them at any size without fetching the rest. */
export function coreTable(tables: { readonly phosphor: IconTable; readonly core: Readonly<Record<string, string>> }): IconTable {
  return Object.fromEntries(
    Object.keys(tables.core).map((name) => {
      const cuts = tables.phosphor[name];
      if (!cuts) throw new Error(`The core icon ${name} is not in the table of drawings.`);
      return [name, cuts];
    }),
  );
}
