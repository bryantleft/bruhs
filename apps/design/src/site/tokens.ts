/**
 * The theme's token file as rows a page can list and a search can find: each token's name, what it copies as, and a
 * short hint. Pure: the caller hands in the parsed file, so nothing here is typed by hand that the package holds.
 */
import { contrast } from "@bruhs/theme/oklch";
import type { Copies } from "./formats.ts";

type RoleValue = string | { readonly token: string; readonly alpha: number } | { readonly mix: readonly [string, string]; readonly weight: number };

/** The shape of `@bruhs/theme/tokens.json` at 0.6. */
export interface TokenFile {
  readonly version: string;
  readonly colors: Readonly<Record<string, { readonly value: string; readonly oklch: readonly number[]; readonly hex: string }>>;
  readonly roles: Readonly<Record<string, { readonly variable: string; readonly utility: string | null; readonly internal: boolean; readonly property?: string; readonly dark: unknown; readonly light: unknown }>>;
  readonly radius: Readonly<Record<string, string>>;
  readonly duration: Readonly<Record<string, string>>;
  readonly ease: Readonly<Record<string, string>>;
  readonly type: Readonly<Record<string, { readonly size: string; readonly lineHeight: string; readonly weight: string; readonly tracking: string; readonly family: string }>>;
  readonly font: Readonly<Record<string, string>>;
  readonly layer: Readonly<Record<string, number>>;
  /** Each fruit's tone: a soft fill, the text on it and an ink, each with a value for the appearances it names. */
  readonly tones: Readonly<Record<string, Readonly<Record<"soft" | "softText" | "ink", unknown>>>>;
  /** The four tones named for what they mean, each with the fruit it is. */
  readonly toneMeanings: Readonly<Record<string, string>>;
}

export type TokenKind = "color" | "role" | "radius" | "duration" | "ease" | "font" | "layer" | "type";

export interface TokenRow {
  readonly kind: TokenKind;
  /** What a page shows and a link points at: `persimmon-500`, `accent-fill`, `rounded-grape`. */
  readonly name: string;
  readonly copies: Copies;
  /** The value, or the nearest thing to one, in a few characters. */
  readonly hint: string;
}

export interface Shade extends TokenRow {
  readonly step: number;
  /**
   * What its step number is drawn in: the darkest or the lightest shade of its own scale, whichever reads better, as
   * a token's name. In the middle of a scale neither reaches 4.5:1, and there it is `black` or `white`.
   */
  readonly ink: string;
  /** Contrast as text on the dark canvas and on the light one. */
  readonly onDark: number;
  readonly onLight: number;
  /** Utilities of the public roles that name this shade in dark or in light. */
  readonly usedBy: readonly string[];
}

export interface Scale {
  readonly key: string;
  readonly name: string;
  readonly use: string;
  readonly shades: readonly Shade[];
}

export interface RoleRow extends TokenRow {
  /** The section of the Roles page it sits in. */
  readonly group: string;
  readonly dark: string;
  readonly light: string;
}

/** The nine scales in the order the site shows them: red first, the neutrals last. */
const SCALES: readonly (readonly [key: string, name: string, use: string])[] = [
  ["lychee", "Lychee", "Use for errors and destructive actions."],
  ["persimmon", "Persimmon", "Reserve for primary actions and focus states."],
  ["durian", "Durian", "Use for warnings and important highlights."],
  ["pandan", "Pandan", "Use for success and availability."],
  ["blueberry", "Blueberry", "Use for information and links."],
  ["mangosteen", "Mangosteen", "Use for decorative accents."],
  ["dragonfruit", "Dragonfruit", "Use for playful highlights."],
  ["rambutan", "Rambutan", "Use for text and foreground details."],
  ["longan", "Longan", "Use for backgrounds and surfaces."],
];
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

const camel = (name: string): string => name.replace(/-([a-z0-9])/g, (_, ch: string) => ch.toUpperCase());
const tokensIn = (value: RoleValue): readonly string[] => (typeof value === "string" ? [value] : "mix" in value ? value.mix : [value.token]);
const words = (value: RoleValue): string =>
  typeof value === "string" ? value : "mix" in value ? `${value.mix[0]} + ${value.mix[1]}` : `${value.token}/${Math.round(value.alpha * 100)}`;

function colorOf(file: TokenFile, name: string): { l: number; c: number; h: number } {
  const found = file.colors[name];
  if (!found) throw new Error(`The token file has no color named ${name}.`);
  const [l, c, h] = found.oklch;
  return { l, c, h };
}

function colorRow(file: TokenFile, name: string): TokenRow {
  const { value, hex } = file.colors[name];
  return { kind: "color", name, copies: { class: `bg-${name}`, variable: `var(--color-${name})`, value, hex, swift: `BruhsPalette.${camel(name)}` }, hint: hex };
}

/** The contrast small text needs on its background. */
const READS = 4.5;
const BLACK = { l: 0, c: 0, h: 0 };
const WHITE = { l: 1, c: 0, h: 0 };

/** The ink a shade's label is drawn in. Black or white always reaches 4.5:1, since one of them is at least 4.58:1. */
function inkOn(file: TokenFile, scale: string, color: { l: number; c: number; h: number }): string {
  const [end] = [`${scale}-950`, `${scale}-50`].map((name) => ({ name, reads: contrast(color, colorOf(file, name)) })).sort((a, b) => b.reads - a.reads);
  if (end.reads >= READS) return end.name;
  return contrast(color, BLACK) >= contrast(color, WHITE) ? "black" : "white";
}

const publicRoles = (file: TokenFile) => Object.entries(file.roles).filter(([, role]) => !role.internal && role.utility !== null);

export function scales(file: TokenFile): Scale[] {
  const dark = colorOf(file, "longan-950");
  const light = colorOf(file, "longan-50");
  return SCALES.map(([key, name, use]) => ({
    key,
    name,
    use,
    shades: STEPS.map((step) => {
      const token = `${key}-${step}`;
      const color = colorOf(file, token);
      const usedBy = publicRoles(file)
        .filter(([, role]) => [role.dark, role.light].some((value) => tokensIn(value as RoleValue).includes(token)))
        .map(([, role]) => role.utility as string);
      return { ...colorRow(file, token), step, ink: inkOn(file, key, color), onDark: contrast(color, dark), onLight: contrast(color, light), usedBy };
    }),
  }));
}

/** The mascot's own three colors, which belong to no scale. */
export function brandRows(file: TokenFile): TokenRow[] {
  return Object.keys(file.colors).filter((name) => !/-\d+$/.test(name)).map((name) => colorRow(file, name));
}

function groupOf(key: string): string {
  if (/^(canvas|surface|well|scrim)/.test(key)) return "Surfaces";
  if (/^text/.test(key)) return "Text";
  if (/^(hairline|fill)/.test(key)) return "Lines and fills";
  if (/^(accent|onAccent|selection|chart)/.test(key)) return "Accents";
  if (/^(danger|onDanger)/.test(key)) return "Danger";
  if (/^status/.test(key)) return "Status";
  if (/^scrollbar/.test(key)) return "Scroll bars";
  throw new Error(`The role ${key} has no section on the Roles page. Give it one in tokens.ts.`);
}

export function roleRows(file: TokenFile): RoleRow[] {
  return publicRoles(file).map(([key, role]) => ({
    kind: "role" as const,
    name: role.utility as string,
    group: groupOf(key),
    copies: { class: `${role.property ?? "bg"}-${role.utility}`, variable: `var(${role.variable})`, swift: `BruhsColor.${key}` },
    dark: words(role.dark as RoleValue),
    light: words(role.light as RoleValue),
    hint: words(role.dark as RoleValue),
  }));
}

export function radiusRows(file: TokenFile): TokenRow[] {
  return Object.entries(file.radius).map(([key, value]) => ({
    kind: "radius" as const,
    name: `rounded-${key}`,
    // Swift has no radius for a full round: a view asks for a capsule instead.
    copies: { class: `rounded-${key}`, variable: `var(--radius-${key})`, value, ...(key === "orb" ? {} : { swift: `BruhsRadius.${key}` }) },
    hint: value,
  }));
}

export function durationRows(file: TokenFile): TokenRow[] {
  return Object.entries(file.duration).map(([key, value]) => ({
    kind: "duration" as const,
    name: `duration-${key}`,
    copies: { class: `duration-${key}`, variable: `var(--duration-${key})`, value, swift: `BruhsMotion.${key}` },
    hint: value,
  }));
}

export function easeRows(file: TokenFile): TokenRow[] {
  return Object.entries(file.ease).map(([key, value]) => ({ kind: "ease" as const, name: `ease-${key}`, copies: { class: `ease-${key}`, variable: `var(--ease-${key})`, value }, hint: value }));
}

export function fontRows(file: TokenFile): TokenRow[] {
  return Object.entries(file.font).map(([key, family]) => ({ kind: "font" as const, name: `font-${key}`, copies: { class: `font-${key}`, variable: `var(--font-${key})` }, hint: family }));
}

export function layerRows(file: TokenFile): TokenRow[] {
  return Object.entries(file.layer).map(([key, value]) => ({ kind: "layer" as const, name: `z-${key}`, copies: { class: `z-${key}`, variable: `var(--z-${key})` }, hint: String(value) }));
}

export function typeRows(file: TokenFile): TokenRow[] {
  return Object.entries(file.type).map(([key, role]) => ({ kind: "type" as const, name: `text-${key}`, copies: { class: `text-${key}` }, hint: `${role.size}, ${role.family}` }));
}

/** Every token as one list, for search and for counting. */
export function allTokens(file: TokenFile): TokenRow[] {
  return [
    ...scales(file).flatMap((scale) => scale.shades),
    ...brandRows(file),
    ...roleRows(file),
    ...radiusRows(file),
    ...durationRows(file),
    ...easeRows(file),
    ...fontRows(file),
    ...layerRows(file),
    ...typeRows(file),
  ];
}

/** A tone's class: a fruit's, with the meanings it also goes by, or a meaning's, with the fruit it is. */
export interface ToneRow {
  /** The class: `tone-pandan`, `tone-normal`. */
  readonly name: string;
  readonly fruit: string;
  /** On a fruit: the meanings that are this fruit's tone under another name. */
  readonly meanings?: readonly string[];
  /** On a meaning: its own name. */
  readonly meaning?: string;
  readonly copies: Copies;
}

/** The seven fruits in the palette's order, then the four meanings. */
export function toneRows(file: TokenFile): ToneRow[] {
  const meanings = Object.entries(file.toneMeanings);
  return [
    ...Object.keys(file.tones).map((fruit) => ({ name: `tone-${fruit}`, fruit, meanings: meanings.filter(([, of]) => of === fruit).map(([meaning]) => meaning), copies: { class: `tone-${fruit}` } })),
    ...meanings.map(([meaning, fruit]) => ({ name: `tone-${meaning}`, fruit, meaning, copies: { class: `tone-${meaning}` } })),
  ];
}
