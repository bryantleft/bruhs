/**
 * The theme's tokens, read once from the `@theme` block of `src/styles/index.css`. The palette lives in CSS because
 * Tailwind apps import that file directly; every other form of the tokens is written from what this returns.
 */
import { readFileSync } from "node:fs";
import type { Oklch } from "../../src/lib/oklch.ts";

export interface ThemeColor {
  /** The value as the stylesheet writes it, for example `oklch(0.589 0.173 25.0)`. */
  readonly value: string;
  readonly oklch: Oklch;
}

export interface Theme {
  /** Literal colour tokens only, keyed without the `--color-` prefix, in source order. */
  readonly colors: ReadonlyMap<string, ThemeColor>;
  readonly radius: Readonly<Record<string, string>>;
  readonly duration: Readonly<Record<string, string>>;
  readonly ease: Readonly<Record<string, string>>;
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

export function parseTheme(css: string): Theme {
  const colors = new Map<string, ThemeColor>();
  const scales = { radius: {}, duration: {}, ease: {} } as Record<"radius" | "duration" | "ease", Record<string, string>>;
  const block = themeBlock(css.replace(/\/\*[\s\S]*?\*\//g, ""));
  for (const [, name, raw] of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    const value = raw.trim();
    if (value.startsWith("var(")) continue;
    const [, scale, key] = name.match(/^(color|radius|duration|ease)-(.+)$/) ?? [];
    if (scale === "color") {
      // `initial` unsets a token. Anything else must be a colour this can read, or it would go missing from every
      // file written from the theme without a word.
      if (value === "initial") continue;
      const literal = value.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/);
      if (!literal) throw new Error(`--color-${key} is written as ${value}. Write it as oklch(L C H): three plain numbers, no percentage, unit or alpha.`);
      colors.set(key, { value, oklch: { l: Number(literal[1]), c: Number(literal[2]), h: Number(literal[3]) } });
    } else if (scale) scales[scale as "radius" | "duration" | "ease"][key] = value;
  }
  return { colors, ...scales };
}

export function readTheme(): Theme {
  return parseTheme(readFileSync(new URL("../../src/styles/index.css", import.meta.url), "utf8"));
}
