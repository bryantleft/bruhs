/**
 * What the site knows of icons: the class that writes one, what one copies as, and how a drawn icon is read back.
 * Pure, and shared by the Icons page, search and the script that draws the icons the page fetches.
 */
import { drawingOf } from "@bruhs/theme/icons/table.mjs";
import type { Copies } from "./formats.ts";

export type IconSize = 16 | 20 | 24;
export const ICON_SIZES: readonly IconSize[] = [16, 20, 24];

/** A drawing on a square grid `box` units wide. */
export interface Drawing {
  readonly box: number;
  readonly paths: readonly string[];
}

/** Each icon's bold, regular and fill cuts, as the theme's table of Phosphor's drawings holds them. */
export type IconTable = Readonly<Record<string, readonly [readonly string[], readonly string[], readonly string[]]>>;

/** Bruhs' own drawings: for each name, the sizes it was drawn at, each on a grid of its own size. */
export type OwnTable = Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;

/** An icon as it is drawn at each size. */
export type Drawn = Readonly<Record<IconSize, Drawing>>;

/** The Bruh's faces, the plain one first. No other set has them: they are Bruhs' alone, with no SF Symbol to match. */
export const FACE_ICONS = ["bruh", "bruh-happy", "bruh-sad", "bruh-surprised", "bruh-wink", "bruh-asleep", "bruh-dead"] as const;
/** The fruits the palette is named for, in the palette's order. They are Bruhs' alone too. */
export const FRUIT_ICONS = ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit", "rambutan", "longan"] as const;

/**
 * What to say of an icon that is not Bruhs' own drawing at every size: that it is Phosphor's, or at which sizes it is.
 * Undefined for one Bruhs drew at all three, which is the rule for the core list and needs no saying on each.
 */
export function phosphorNote(own: OwnTable, name: string): string | undefined {
  // A table is an object, and every object answers to "constructor". Only a name of its own is a drawing.
  const drawn = Object.hasOwn(own, name) ? own[name] : {};
  const left = ICON_SIZES.filter((size) => !drawn[String(size)]);
  if (left.length === 0) return undefined;
  return left.length === ICON_SIZES.length ? "Phosphor's drawing" : `Phosphor's at ${left.join(" and ")}`;
}

/**
 * What the Core section says of whose drawings it shows: all of them Bruhs' own, or how many, and where the others
 * say they are Phosphor's.
 */
export function coreWords(total: number, ours: number): string {
  const drawn = "Bruhs' own drawings, in one 1.5px stroke at 16, 20 and 24, with their straight edges on the pixel grid.";
  if (ours === total) return `All ${total} are ${drawn}`;
  return `${ours} of the ${total} are ${drawn} ${total - ours === 1 ? "The other says on its tile that it is Phosphor's." : "The others say on their tiles that they are Phosphor's."}`;
}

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

/**
 * The icons named, each as the theme draws it at each size: a drawing of Bruhs' own where there is one, on a grid of
 * that size, and Phosphor's otherwise. It is what the page needs to draw them at any size without fetching the table.
 */
export function drawnIcons(tables: { readonly phosphor: IconTable; readonly bruhs: OwnTable }, names: readonly string[]): Record<string, Drawn> {
  const all = tables as unknown as Parameters<typeof drawingOf>[0];
  return Object.fromEntries(
    names.map((name) => {
      const at = (size: IconSize): Drawing => {
        const drawing = drawingOf(all, name, size);
        if (!drawing) throw new Error(`The icon ${name} has no drawing at ${size}.`);
        return drawing;
      };
      return [name, { 16: at(16), 20: at(20), 24: at(24) }];
    }),
  );
}
