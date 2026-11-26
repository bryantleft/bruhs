/**
 * What search knows: one record per page, section, token, class and icon of Bruhs' own. Built once at build time from the page list, the
 * guide and the token file, and searched in the page. Keys are one letter, since the file travels to every visitor.
 */
import { CLASS_PAGES, UTILITY_PAGES } from "./classes.ts";
import type { Copies } from "./formats.ts";
import { type GuideBlock, outlineOf } from "./guide.ts";
import { score } from "./match.ts";
import type { PageEntry } from "./pages.ts";
import type { TokenKind, TokenRow } from "./tokens.ts";

export type RecordKind = "token" | "class" | "icon" | "section" | "page";

export interface SearchRecord {
  readonly k: RecordKind;
  /** The name shown and matched first. */
  readonly n: string;
  /** Other strings that find it: a variable, a hex, a Swift name. */
  readonly a?: readonly string[];
  /** A hint at the row's end: the page it is on, or a page's group. */
  readonly h: string;
  /** Where it lives, with its anchor. */
  readonly u: string;
  /** What Enter copies, for a token or a class. */
  readonly c?: Copies;
  /** A CSS color to draw beside a color or a role. */
  readonly w?: string;
  /** Set on an icon that shares its name with a section, which leads when both fit a query equally. */
  readonly s?: 1;
}

export interface SearchGroup {
  readonly kind: RecordKind;
  /** The best few. */
  readonly results: readonly SearchRecord[];
  /** How many matched in all, which may be more than `results` holds. */
  readonly total: number;
}

/** The page each kind of token is listed on. The mascot's colors sit on the logo's page, which has no row for them. */
const TOKEN_PAGES: Readonly<Record<TokenKind, string>> = { color: "/colors", role: "/roles", radius: "/radius", duration: "/motion", ease: "/motion", font: "/typography", type: "/typography", layer: "/overlays" };

export function buildIndex(input: {
  readonly pages: readonly PageEntry[];
  readonly blocks: readonly GuideBlock[];
  readonly changelog: string;
  readonly tokens: readonly TokenRow[];
  readonly classes: readonly string[];
  /** Utilities a page lists by name: the named animations and the tones. */
  readonly utilities?: readonly string[];
  /** The icons the Icons page draws itself: the core ones, each with its SF Symbol, and the faces and fruits, which have none. */
  readonly icons: readonly { readonly name: string; readonly symbol?: string }[];
}): SearchRecord[] {
  const named = (path: string): string => {
    const page = input.pages.find((entry) => entry.path === path);
    if (!page) throw new Error(`Search points at ${path}, which the page list lacks.`);
    return page.name;
  };
  const records: SearchRecord[] = [];
  for (const row of input.tokens) {
    const mascot = row.kind === "color" && !/-\d+$/.test(row.name);
    const path = mascot ? "/bruhs" : TOKEN_PAGES[row.kind];
    const also = Object.values(row.copies).filter((text) => text !== row.name);
    const swatch = row.kind === "color" || row.kind === "role" ? row.copies.variable : undefined;
    records.push({ k: "token", n: row.name, ...(also.length ? { a: also } : {}), h: named(path), u: mascot ? path : `${path}#${row.name}`, c: row.copies, ...(swatch ? { w: swatch } : {}) });
  }
  for (const name of input.classes) {
    const address = CLASS_PAGES[name];
    if (!address) throw new Error(`The class ${name} has no page. Give it one in classes.ts.`);
    records.push({ k: "class", n: name, h: named(address.split("#")[0]), u: address, c: { class: name } });
  }
  for (const name of input.utilities ?? []) {
    const address = UTILITY_PAGES[name];
    if (!address) throw new Error(`The utility ${name} has no page. Give it one in classes.ts.`);
    records.push({ k: "class", n: name, h: named(address.split("#")[0]), u: address, c: { class: name } });
  }
  // A fruit is named for its color, and the plain face for the Bruh. Someone who types such a name is looking for
  // the color or the mascot first, so the icon of the same name follows its section.
  const sections = new Set(input.pages.filter((page) => page.kind !== "home").flatMap((page) => outlineOf(page, input.blocks, input.changelog).flatMap((entry) => [entry, ...(entry.children ?? [])].map((section) => section.title.toLowerCase()))));
  for (const { name, symbol } of input.icons) {
    // Found by its name, by its class as it is written, and by the Mac's name for it. The rest of Phosphor is found on
    // the Icons page, with its own filter: 1,512 records would not travel to every visitor.
    const written = `icon-${name}`;
    records.push({ k: "icon", n: name, a: symbol && symbol !== name ? [written, symbol] : [written], h: named("/icons"), u: `/icons#${written}`, c: symbol ? { class: written, swift: symbol } : { class: written }, ...(sections.has(name) ? { s: 1 as const } : {}) });
  }
  for (const page of input.pages) {
    // Overview's sections are the sidebar's groups: nothing a search should land on.
    if (page.kind === "home") continue;
    for (const entry of outlineOf(page, input.blocks, input.changelog)) {
      for (const section of [entry, ...(entry.children ?? [])]) records.push({ k: "section", n: section.title, h: page.name, u: `${page.path}#${section.id}` });
    }
  }
  for (const page of input.pages) records.push({ k: "page", n: page.name, h: page.group === "Header" ? "" : page.group, u: page.path });
  return records;
}

/** Which group leads when two fit a query equally well. */
const ORDER: readonly RecordKind[] = ["token", "class", "icon", "section", "page"];

/** The records that fit a query, grouped by kind. Groups come best first, each with its best few and its count. */
export function search(records: readonly SearchRecord[], query: string, perGroup = 6): SearchGroup[] {
  const scored = new Map<RecordKind, { record: SearchRecord; fit: number }[]>();
  for (const record of records) {
    // A section also answers to its page: thirteen are called Rules, and "motion rules" is how one is asked for.
    const fit = score(query, record.n, record.k === "section" ? [...(record.a ?? []), record.h] : record.a);
    if (fit <= 0) continue;
    // An icon that shares its name with a section gives way to it by a hair, and to nothing else.
    const rank = record.s ? fit - 0.001 : fit;
    if (!scored.has(record.k)) scored.set(record.k, []);
    scored.get(record.k)?.push({ record, fit: rank });
  }
  return ORDER.filter((kind) => scored.has(kind))
    .map((kind) => {
      const hits = (scored.get(kind) ?? []).sort((a, b) => b.fit - a.fit || a.record.n.length - b.record.n.length || a.record.n.localeCompare(b.record.n));
      return { kind, best: hits[0].fit, results: hits.slice(0, perGroup).map((hit) => hit.record), total: hits.length };
    })
    .sort((a, b) => b.best - a.best || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
    .map(({ kind, results, total }) => ({ kind, results, total }));
}
