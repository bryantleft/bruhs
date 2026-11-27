/**
 * What `bruhs-theme-brand` writes into an app, and how it knows a file is current.
 *
 * A PNG is not compared byte for byte: the renderer may round a pixel differently on another machine, and a check
 * that fails on a Linux runner for a file drawn on a Mac would be no check at all. Each PNG carries a stamp instead,
 * a hash of the SVG it was rendered from, and the check compares the stamp with the SVG the tokens draw today.
 *
 * A card is laid out by satori, whose output may change with a patch release, so its stamp is a hash of what it is
 * drawn from instead: its words, its colors, its fonts and the layout's version. Checking one needs neither satori
 * nor the renderer.
 */
import { createHash } from "node:crypto";
import { crc32 } from "node:zlib";
import { appIconSvg, bruhSvg, webManifest } from "../../src/lib/brand.ts";

export interface BrandRequest {
  /** The app's name, for its manifest. */
  readonly name: string;
  readonly shortName?: string;
  /** Each expression as a logo file, in both cuts, under `bruhs/`. */
  readonly logos?: boolean;
}

/**
 * A file written as it is, a PNG rendered from an SVG at a width (an ICO holds that PNG), or the card, known by a
 * description of what it is drawn from.
 */
export type Entry =
  | { readonly path: string; readonly text: string }
  | { readonly path: string; readonly svg: string; readonly width: number; readonly ico?: true }
  | { readonly path: string; readonly card: string; readonly width: number };

/** The card's layout. Raise it whenever `src/lib/brand-card.ts` draws a card differently, so every card goes stale. */
export const CARD_LAYOUT = 1;

const VARIANTS = ["left", "original", "right"] as const;

/** Every file an app gets, in the order they are written. `card` describes an app's card, for an app that has one. */
export function brandPlan(request: BrandRequest, card?: string): Entry[] {
  const small = bruhSvg({ cut: "small" });
  const plan: Entry[] = [
    { path: "favicon.svg", text: small },
    { path: "favicon.ico", svg: small, width: 32, ico: true },
    { path: "apple-touch-icon.png", svg: appIconSvg(180), width: 180 },
    { path: "icon-192.png", svg: appIconSvg(192), width: 192 },
    { path: "icon-512.png", svg: appIconSvg(512), width: 512 },
    { path: "manifest.webmanifest", text: webManifest({ name: request.name, shortName: request.shortName }) },
  ];
  if (request.logos) {
    for (const variant of VARIANTS) plan.push({ path: `bruhs/${variant}.svg`, text: bruhSvg({ variant }) });
    for (const variant of VARIANTS) plan.push({ path: `bruhs/${variant}-small.svg`, text: bruhSvg({ variant, cut: "small" }) });
  }
  if (card) plan.push({ path: "card.png", card, width: 1200 });
  return plan;
}

const KEYWORD = "bruhs-source";

/**
 * What a file is drawn from, as the stamp records it: a PNG's drawing with the size it is rendered at and whether an
 * ICO holds it, or the card's description.
 */
export function sourceOf(entry: Entry): string {
  if ("text" in entry) return entry.text;
  if ("card" in entry) return `card ${entry.width}\n${entry.card}`;
  return `${entry.ico ? "ico" : "png"} ${entry.width}\n${entry.svg}`;
}

/** The first 16 hex digits of the source's SHA-256. */
export const sourceHash = (svg: string): string => createHash("sha256").update(svg).digest("hex").slice(0, 16);

/** The PNG with a text chunk after its header that names the drawing it was rendered from. */
export function stamp(png: Uint8Array, svg: string): Uint8Array {
  const data = Buffer.from(`${KEYWORD}\0${sourceHash(svg)}`, "latin1");
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write("tEXt", 4, "latin1");
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, 8 + data.length)), 8 + data.length);
  // The signature is 8 bytes and the header chunk 25: the stamp goes straight after them.
  const at = 8 + 25;
  return Uint8Array.from(Buffer.concat([png.subarray(0, at), chunk, png.subarray(at)]));
}

/** The stamp in a PNG, or in the first image of an ICO, or undefined: for a file cut short too. */
export function stampOf(bytes: Uint8Array): string | undefined {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (file.length < 8) return undefined;
  const ico = file.readUInt16LE(0) === 0 && file.readUInt16LE(2) === 1;
  if (ico && file.length < 22) return undefined;
  const png = ico ? file.subarray(file.readUInt32LE(18)) : file;
  for (let at = 8; at + 12 <= png.length && at + 12 + png.readUInt32BE(at) <= png.length; ) {
    const length = png.readUInt32BE(at);
    const type = png.toString("latin1", at + 4, at + 8);
    if (type === "tEXt") {
      const [keyword, text] = png.toString("latin1", at + 8, at + 8 + length).split("\0");
      if (keyword === KEYWORD) return text;
    }
    if (type === "IEND") return undefined;
    at += 12 + length;
  }
  return undefined;
}

/** Whether a file on disk is what the entry writes. A missing file is not. */
export function isCurrent(entry: Entry, current: Uint8Array | undefined): boolean {
  if (!current) return false;
  if ("text" in entry) return Buffer.from(current).toString("utf8") === entry.text;
  return stampOf(current) === sourceHash(sourceOf(entry));
}

export type Render = (svg: string, width: number) => Uint8Array;

/**
 * The PNG renderer, from `@resvg/resvg-js`. It is an optional peer of the package, since only an app that writes its
 * files needs it: a missing one is said in a line, not a stack.
 */
export async function loadRenderer(importer: () => Promise<unknown> = () => import("@resvg/resvg-js")): Promise<Render> {
  let module: { Resvg: new (svg: string, options: object) => { render(): { asPng(): Uint8Array } } };
  try {
    module = (await importer()) as typeof module;
  } catch (error) {
    if ((error as { code?: string }).code === "ERR_MODULE_NOT_FOUND") throw new Error("bruhs-theme-brand draws its PNGs with @resvg/resvg-js. Add it to the app's development dependencies.");
    throw error;
  }
  return (svg, width) => new module.Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
}
