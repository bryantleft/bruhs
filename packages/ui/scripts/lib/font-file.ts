/**
 * Reads what the theme needs to know of a font file: which characters it has and how tall and wide it sets them.
 * It reads WOFF and WOFF2, the two forms the package ships, with nothing but Node.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { brotliDecompressSync, inflateSync } from "node:zlib";

/** The tables WOFF2 names by number, in the order its specification lists them. Number 63 means the tag is spelled out. */
const KNOWN_TAGS = [
  "cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep", "CFF ", "VORG", "EBDT",
  "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE", "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH",
  "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar", "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar",
  "gvar", "hsty", "just", "lcar", "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill",
] as const;

interface Font {
  readonly tables: Map<string, Buffer>;
  /** Tables WOFF2 stores in a form of its own, which this reader does not undo. */
  readonly transformed: ReadonlySet<string>;
}

function readWoff(data: Buffer): Font {
  const tables = new Map<string, Buffer>();
  const count = data.readUInt16BE(12);
  for (let i = 0; i < count; i++) {
    const at = 44 + i * 20;
    const tag = data.toString("latin1", at, at + 4);
    const offset = data.readUInt32BE(at + 4);
    const stored = data.readUInt32BE(at + 8);
    const length = data.readUInt32BE(at + 12);
    const raw = data.subarray(offset, offset + stored);
    tables.set(tag, stored < length ? inflateSync(raw) : raw);
  }
  return { tables, transformed: new Set() };
}

function readWoff2(data: Buffer, file: string): Font {
  if (data.toString("latin1", 4, 8) === "ttcf") throw new Error(`${file} is a font collection, which this reader does not read.`);
  const count = data.readUInt16BE(12);
  const compressedSize = data.readUInt32BE(20);
  let at = 48;
  /** WOFF2's variable-length number: seven bits a byte, the top bit set on all but the last. */
  const number = (): number => {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = data[at++];
      value = value * 128 + (byte & 0x7f);
      if ((byte & 0x80) === 0) return value;
    }
    throw new Error(`${file} has a table length this reader can't read.`);
  };
  const entries: { tag: string; length: number; transformed: boolean }[] = [];
  for (let i = 0; i < count; i++) {
    const flags = data[at++];
    const index = flags & 0x3f;
    const tag = index === 63 ? data.toString("latin1", at, (at += 4)) : KNOWN_TAGS[index];
    const version = flags >> 6;
    const original = number();
    // The glyph outlines and their index are transformed at version 0. Every other table is at any version but 0.
    const transformed = tag === "glyf" || tag === "loca" ? version === 0 : version !== 0;
    entries.push({ tag, length: transformed ? number() : original, transformed });
  }
  const body = brotliDecompressSync(data.subarray(at, at + compressedSize));
  const tables = new Map<string, Buffer>();
  let offset = 0;
  for (const { tag, length } of entries) {
    tables.set(tag, body.subarray(offset, offset + length));
    offset += length;
  }
  return { tables, transformed: new Set(entries.filter((entry) => entry.transformed).map((entry) => entry.tag)) };
}

function readFont(file: string): Font {
  const data = readFileSync(file);
  const signature = data.length >= 4 ? data.toString("latin1", 0, 4) : "";
  if (signature === "wOFF") return readWoff(data);
  if (signature === "wOF2") return readWoff2(data, file);
  throw new Error(`${file} is not a WOFF or WOFF2 font.`);
}

/** A font file's tables by tag, each as the bytes a plain font would hold, unless WOFF2 keeps it in a form of its own. */
export function readTables(file: string): Map<string, Buffer> {
  return readFont(file).tables;
}

function table(font: Font, tag: string, file: string): Buffer {
  const found = font.tables.get(tag);
  if (!found) throw new Error(`${file} has no ${tag.trim()} table.`);
  return found;
}

/** Each character the font has and the glyph it draws it with, from the widest character map the font holds. */
function charMap(font: Font, file: string): Map<number, number> {
  const cmap = table(font, "cmap", file);
  const subtables: { format: number; at: number }[] = [];
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const at = cmap.readUInt32BE(4 + i * 8 + 4);
    subtables.push({ format: cmap.readUInt16BE(at), at });
  }
  const map = new Map<number, number>();
  const wide = subtables.find((s) => s.format === 12);
  if (wide) {
    const groups = cmap.readUInt32BE(wide.at + 12);
    for (let g = 0; g < groups; g++) {
      const at = wide.at + 16 + g * 12;
      const [first, last, glyph] = [cmap.readUInt32BE(at), cmap.readUInt32BE(at + 4), cmap.readUInt32BE(at + 8)];
      for (let code = first; code <= last; code++) if (glyph + code - first !== 0) map.set(code, glyph + code - first);
    }
    return map;
  }
  const basic = subtables.find((s) => s.format === 4);
  if (!basic) throw new Error(`${file} has no character map this reader can read.`);
  const segments = cmap.readUInt16BE(basic.at + 6) / 2;
  const ends = basic.at + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const offsets = deltas + segments * 2;
  for (let s = 0; s < segments; s++) {
    const [last, first, delta, offset] = [cmap.readUInt16BE(ends + s * 2), cmap.readUInt16BE(starts + s * 2), cmap.readUInt16BE(deltas + s * 2), cmap.readUInt16BE(offsets + s * 2)];
    for (let code = first; code <= last && code !== 0xffff; code++) {
      let glyph: number;
      if (offset === 0) glyph = (code + delta) & 0xffff;
      else {
        const stored = cmap.readUInt16BE(offsets + s * 2 + offset + (code - first) * 2);
        glyph = stored === 0 ? 0 : (stored + delta) & 0xffff;
      }
      if (glyph !== 0) map.set(code, glyph);
    }
  }
  return map;
}

/** The characters a font has, as code points in ascending order. */
export function codePoints(file: string): number[] {
  return [...charMap(readFont(file), file).keys()].sort((a, b) => a - b);
}

export interface Measurements {
  readonly unitsPerEm: number;
  /** Height above the baseline, in the font's units. */
  readonly ascent: number;
  /** Depth below the baseline, in the font's units, as a positive number. */
  readonly descent: number;
  readonly lineGap: number;
  /** Whether the font asks for its typographic measurements, which browsers then use on every platform. */
  readonly useTypoMetrics: boolean;
}

/** How tall a font sets its lines: the measurements a browser lays text out with. */
export function measurements(file: string): Measurements {
  const font = readFont(file);
  const [head, hhea, os2] = [table(font, "head", file), table(font, "hhea", file), table(font, "OS/2", file)];
  const useTypoMetrics = (os2.readUInt16BE(62) & 0x80) !== 0;
  const [ascent, descent, lineGap] = useTypoMetrics ? [os2.readInt16BE(68), os2.readInt16BE(70), os2.readInt16BE(72)] : [hhea.readInt16BE(4), hhea.readInt16BE(6), hhea.readInt16BE(8)];
  return { unitsPerEm: head.readUInt16BE(18), ascent, descent: -descent, lineGap, useTypoMetrics };
}

/** How far a character moves the pen, in the font's units. */
export function advanceOf(file: string, codePoint: number): number {
  const font = readFont(file);
  const name = path.basename(file);
  const glyph = charMap(font, file).get(codePoint);
  if (glyph === undefined) throw new Error(`${name} has no character U+${codePoint.toString(16).toUpperCase()}.`);
  if (font.transformed.has("hmtx")) throw new Error(`${name} keeps its advances in WOFF2's own form. Read them from the WOFF.`);
  const widths = table(font, "hhea", file).readUInt16BE(34);
  // Glyphs past the last full entry share its advance.
  return table(font, "hmtx", file).readUInt16BE(Math.min(glyph, widths - 1) * 4);
}

/** The OpenType features a font offers for swapping glyphs, such as its stylistic sets: each tag once, in order. */
export function featuresOf(file: string): string[] {
  const gsub = table(readFont(file), "GSUB", file);
  const list = gsub.readUInt16BE(6);
  const tags = new Set<string>();
  for (let i = 0; i < gsub.readUInt16BE(list); i++) tags.add(gsub.toString("latin1", list + 2 + i * 6, list + 6 + i * 6));
  return [...tags].sort();
}
