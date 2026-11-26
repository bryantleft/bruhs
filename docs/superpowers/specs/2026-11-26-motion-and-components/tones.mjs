#!/usr/bin/env node
/**
 * tones.mjs: the tone table this design proposes, measured against the theme's own contrast floors.
 *
 * A tone is a fruit as three colors: a soft fill, the text that sits on it, and an ink for marks and links on a plain
 * surface. Each has a value for dark, light and the two increased-contrast appearances, picked from the fruit's scale
 * by one rule, with the exceptions written out below. Run it to print every pair's contrast on every surface:
 *
 *   node docs/superpowers/specs/2026-11-26-motion-and-components/tones.mjs          the table and any pair under its floor
 *   node docs/superpowers/specs/2026-11-26-motion-and-components/tones.mjs --css    the tone classes, as the mockups use them
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UI = path.resolve(HERE, "../../../../packages/ui");
const { contrast, over } = await import(path.join(UI, "src/lib/oklch.ts"));
const { semanticColors, surfaceRoles, APPEARANCES } = await import(path.join(UI, "src/lib/semantic.ts"));
const { readTheme } = await import(path.join(UI, "scripts/lib/theme.ts"));
const { resolve, valueOf } = await import(path.join(UI, "scripts/lib/roles.ts"));

export const FRUITS = ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit"];
/** What a status is drawn in. A tone named for a meaning is the fruit's tone under another name. */
export const MEANINGS = { accent: "persimmon", normal: "pandan", warning: "durian", critical: "lychee" };

/** The rule: which step of a fruit's scale each part takes, by appearance. */
const RULE = {
  soft: { dark: [500, 0.16], light: [500, 0.14], darkHighContrast: [500, 0.16], lightHighContrast: [500, 0.14] },
  softText: { dark: 200, light: 800, darkHighContrast: 100, lightHighContrast: 900 },
  ink: { dark: 400, light: 700, darkHighContrast: 300, lightHighContrast: 800 },
};
/** Where a fruit leaves the rule, and why. Filled in from what this script measures. */
export const EXCEPTIONS = JSON.parse(process.env.TONE_EXCEPTIONS ?? "null") ?? {
  // Lychee's soft fill in light is the danger role's: 12%.
  lychee: { soft: { light: [500, 0.12], lightHighContrast: [500, 0.12] } },
  // Persimmon in light with increased contrast is the accent role's: the end of the scale.
  persimmon: { softText: { lightHighContrast: 950 } },
  // Durian is the lightest fruit, so on light its ink sits a step darker, as the warning role's does.
  durian: { ink: { light: 800, lightHighContrast: 900 }, softText: { light: 900, lightHighContrast: 950 } },
  // Dragonfruit is the darkest at its 400, which on a raised surface in dark is 4.04:1 as text. A step lighter holds.
  dragonfruit: { ink: { dark: 300, darkHighContrast: 200 } },
};

export function toneOf(fruit) {
  const part = (name) => Object.fromEntries(APPEARANCES.map((appearance) => [appearance, EXCEPTIONS[fruit]?.[name]?.[appearance] ?? RULE[name][appearance]]));
  return { soft: part("soft"), softText: part("softText"), ink: part("ink") };
}

const theme = readTheme();
const color = (token) => {
  const found = theme.colors.get(token);
  if (!found) throw new Error(`No --color-${token}.`);
  return found.oklch;
};

if (process.argv.includes("--css")) {
  const value = (fruit, name, appearance) => {
    const step = toneOf(fruit)[name][appearance];
    return Array.isArray(step) ? `color-mix(in oklab, var(--color-${fruit}-${step[0]}) ${step[1] * 100}%, transparent)` : `var(--color-${fruit}-${step})`;
  };
  const block = (appearance, wrap) =>
    [...FRUITS.map((fruit) => [fruit, fruit]), ...Object.entries(MEANINGS)]
      .map(([name, fruit]) => `${wrap(`.tone-${name}`)} { --tone-soft: ${value(fruit, "soft", appearance)}; --tone-soft-text: ${value(fruit, "softText", appearance)}; --tone-ink: ${value(fruit, "ink", appearance)}; }`)
      .join("\n");
  console.log(
    [
      "/* Written by tones.mjs --css. The mockups' stand-in for what the theme's generator will write. */",
      block("dark", (s) => s),
      block("light", (s) => `[data-theme="light"] ${s}, ${s}[data-theme="light"]`),
      block("darkHighContrast", (s) => `[data-contrast="more"] ${s}`),
      block("lightHighContrast", (s) => `[data-theme="light"][data-contrast="more"] ${s}, [data-contrast="more"] [data-theme="light"] ${s}`),
    ].join("\n"),
  );
} else {
  const failures = [];
  const rows = [];
  for (const fruit of FRUITS) {
    const tone = toneOf(fruit);
    for (const appearance of APPEARANCES) {
      const canvas = resolve(valueOf(semanticColors.canvas, appearance), theme);
      const cells = [];
      for (const surfaceName of surfaceRoles) {
        const surface = resolve(valueOf(semanticColors[surfaceName], appearance), theme, canvas);
        const [softStep, alpha] = tone.soft[appearance];
        const fill = over(color(`${fruit}-${softStep}`), alpha, surface);
        const onSoft = contrast(color(`${fruit}-${tone.softText[appearance]}`), fill);
        const ink = contrast(color(`${fruit}-${tone.ink[appearance]}`), surface);
        const inkOnSoft = contrast(color(`${fruit}-${tone.ink[appearance]}`), fill);
        cells.push(`${onSoft.toFixed(2)}/${ink.toFixed(2)}/${inkOnSoft.toFixed(2)}`);
        if (onSoft < 4.5) failures.push(`${fruit} soft text on its fill over ${surfaceName} (${appearance}) is ${onSoft.toFixed(2)}:1`);
        if (ink < 4.5) failures.push(`${fruit} ink on ${surfaceName} (${appearance}) is ${ink.toFixed(2)}:1`);
        if (inkOnSoft < 3) failures.push(`${fruit} ink on its own soft fill over ${surfaceName} (${appearance}) is ${inkOnSoft.toFixed(2)}:1 (a mark needs 3)`);
      }
      rows.push(`${fruit.padEnd(12)}${appearance.padEnd(19)}${cells.join("  ")}`);
    }
  }
  console.log(`soft text on fill / ink on surface / ink on fill, over: ${surfaceRoles.join(", ")}`);
  console.log(rows.join("\n"));
  console.log(failures.length ? `\n${failures.length} under the floor:\n${failures.join("\n")}` : "\nEvery pair holds its floor: 4.5:1 for soft text and for ink, 3:1 for ink on its own fill.");
}
