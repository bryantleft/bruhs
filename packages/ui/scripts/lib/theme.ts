/**
 * The theme's tokens, read once from the `@theme` block of `src/styles/index.css`. The palette lives in CSS because
 * Tailwind apps import that file directly; every other form of the tokens is written from what this returns.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Oklch } from "../../src/lib/oklch.ts";

export interface ThemeColor {
  /** The value as the stylesheet writes it, for example `oklch(0.589 0.173 25.0)`. */
  readonly value: string;
  readonly oklch: Oklch;
}

/** A text role: what one `text-*` utility sets. */
export interface ThemeType {
  readonly size: string;
  readonly lineHeight: string;
  readonly weight: string;
  readonly tracking: string;
  /** A key of the theme's `font`. */
  readonly family: string;
}

export interface Theme {
  /** Literal colour tokens only, keyed without the `--color-` prefix, in source order. */
  readonly colors: ReadonlyMap<string, ThemeColor>;
  readonly radius: Readonly<Record<string, string>>;
  readonly duration: Readonly<Record<string, string>>;
  readonly ease: Readonly<Record<string, string>>;
  /** The five Monaspace families by their short name. The `sans` and `mono` aliases are left out. */
  readonly font: Readonly<Record<string, string>>;
  /** Text roles, keyed without the `text-` prefix, in source order. */
  readonly type: Readonly<Record<string, ThemeType>>;
  /** Stacking layers, keyed without the `--z-` prefix. They live in `:root`, outside the `@theme` block. */
  readonly layer: Readonly<Record<string, number>>;
}

function themeBlock(css: string): string {
  const start = css.search(/@theme\b[^{;]*\{/);
  if (start < 0) throw new Error("The stylesheet has no @theme block.");
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth += 1;
    else if (css[i] === "}" && --depth === 0) return css.slice(open + 1, i);
  }
  throw new Error("The stylesheet's @theme block never closes.");
}

const TYPE_PARTS = { size: "font-size", lineHeight: "line-height", weight: "font-weight", tracking: "letter-spacing" } as const;

/** The `text-*` utilities. One that can't be read stops here by name, or its row would go missing without a word. */
function parseType(css: string, font: Record<string, string>): Record<string, ThemeType> {
  const type: Record<string, ThemeType> = {};
  for (const [, name, body] of css.matchAll(/@utility\s+text-([\w-]+)\s*\{([^}]*)\}/g)) {
    const declared = new Map([...body.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)].map(([, property, value]) => [property, value.trim()]));
    const read = (property: string): string => {
      const value = declared.get(property);
      if (value === undefined) throw new Error(`text-${name} sets no ${property}.`);
      return value;
    };
    const family = read("font-family").match(/^var\(--font-([\w-]+)\)/)?.[1];
    if (!family || !(family in font)) throw new Error(`text-${name} names the family ${family ?? read("font-family")}, which the theme doesn't have.`);
    type[name] = { size: read(TYPE_PARTS.size), lineHeight: read(TYPE_PARTS.lineHeight), weight: read(TYPE_PARTS.weight), tracking: read(TYPE_PARTS.tracking), family };
  }
  return type;
}

export function parseTheme(css: string): Theme {
  const colors = new Map<string, ThemeColor>();
  const scales = { radius: {}, duration: {}, ease: {}, font: {} } as Record<"radius" | "duration" | "ease" | "font", Record<string, string>>;
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const block = themeBlock(plain);
  for (const [, name, raw] of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    const value = raw.trim();
    if (value.startsWith("var(")) continue;
    const [, scale, key] = name.match(/^(color|radius|duration|ease|font)-(.+)$/) ?? [];
    if (scale === "color") {
      // `initial` unsets a token. Anything else must be a colour this can read, or it would go missing from every
      // file written from the theme without a word.
      if (value === "initial") continue;
      const literal = value.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/);
      if (!literal) throw new Error(`--color-${key} is written as ${value}. Write it as oklch(L C H): three plain numbers, no percentage, unit or alpha.`);
      colors.set(key, { value, oklch: { l: Number(literal[1]), c: Number(literal[2]), h: Number(literal[3]) } });
    } else if (scale === "font") scales.font[key] = value.replace(/^["']|["']$/g, "");
    else if (scale) scales[scale as "radius" | "duration" | "ease"][key] = value;
  }
  const layer = Object.fromEntries([...plain.matchAll(/--z-([\w-]+):\s*(\d+)\s*;/g)].map(([, name, value]) => [name, Number(value)]));
  return { colors, ...scales, type: parseType(plain, scales.font), layer };
}

/**
 * The package's folder: the nearest one above this file that has a package.json. Counted from the file rather than
 * written as a relative path, because this module also runs as a copy compiled into dist/tokens.
 */
export function packageRoot(): string {
  let folder = path.dirname(fileURLToPath(import.meta.url));
  while (!existsSync(path.join(folder, "package.json"))) {
    const above = path.dirname(folder);
    if (above === folder) throw new Error("The theme's stylesheet can't be found: no package.json above the token writers.");
    folder = above;
  }
  return folder;
}

export function readTheme(): Theme {
  return parseTheme(readFileSync(path.join(packageRoot(), "src", "styles", "index.css"), "utf8"));
}
