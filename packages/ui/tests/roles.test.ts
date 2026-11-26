import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { assertRolesExist, cssValue, kebab, propertyOf, resolve, roleUtility, roleVariable, tokensIn, valueFor, valueOf } from "../scripts/lib/roles.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { toHex } from "../src/lib/oklch.ts";
import { APPEARANCES, type RoleValue, semanticColors, type SemanticColor, TONE_FLOORS, TONE_FRUITS, TONE_MEANINGS, tones } from "../src/lib/semantic.ts";

const theme = readTheme();
const names = Object.keys(semanticColors) as SemanticColor[];

describe("the role table", () => {
  test("has 41 roles, 12 of them internal", () => {
    assert.equal(names.length, 41);
    assert.deepEqual(
      names.filter((n) => "internal" in semanticColors[n]).sort(),
      ["accentFillActive", "accentFillHover", "accentSoftHover", "controlRaised", "dangerFillHover", "dangerSoftHover", "dot", "meterLeft", "meterRight", "ring", "scrollbarRaised", "scrollbarRaisedHover"],
    );
  });
  test("names only tokens that exist", () => {
    for (const name of names) for (const appearance of ["dark", "light", "darkHighContrast", "lightHighContrast"] as const) {
      for (const token of tokensIn(valueFor(name, appearance))) assert.ok(theme.colors.has(token), `${name} (${appearance}) names ${token}`);
    }
  });
  test("keeps the values the Swift app already uses", () => {
    assert.equal(semanticColors.text.dark, "rambutan-100");
    assert.deepEqual(semanticColors.hairline.lightHighContrast, { token: "longan-950", alpha: 0.25 });
  });
  test("strengthens every hover fill and the selection with increased contrast", () => {
    // A state shown by a see-through fill has to grow with the contrast setting, as the neutral one does. A soft
    // fill that kept its strength would read weaker than the neutral row beside it.
    const alpha = (value: RoleValue) => (typeof value === "object" && "alpha" in value ? value.alpha : null);
    const states = names.filter((name) => (name.endsWith("Hover") || name === "selection") && alpha(semanticColors[name].dark) !== null);
    assert.deepEqual(states, ["fillHover", "accentSoftHover", "selection", "dangerSoftHover"]);
    for (const name of states) for (const scheme of ["dark", "light"] as const) {
      const more = alpha(valueFor(name, `${scheme}HighContrast`));
      assert.ok(more !== null && more > alpha(valueFor(name, scheme))!, `${name} (${scheme}) is no stronger with increased contrast`);
    }
  });
  test("holds the new values", () => {
    assert.deepEqual(semanticColors.surfaceFloating.dark, { mix: ["longan-800", "longan-700"], weight: 0.1 });
    assert.equal(semanticColors.surfaceFloating.light, "rambutan-50");
    assert.deepEqual(semanticColors.fillHover.darkHighContrast, { token: "rambutan-100", alpha: 0.2 });
    assert.deepEqual(semanticColors.dangerFillHover.dark, { mix: ["lychee-600", "lychee-500"], weight: 0.6 });
    assert.equal(semanticColors.scrollbarRaised.dark, "longan-500");
  });
});

describe("helpers", () => {
  test("name the property each public role usually colours", () => {
    assert.equal(propertyOf("canvas"), "bg");
    assert.equal(propertyOf("accentFill"), "bg");
    assert.equal(propertyOf("textSecondary"), "text");
    assert.equal(propertyOf("accentSoftText"), "text");
    assert.equal(propertyOf("onDangerFill"), "text");
    assert.equal(propertyOf("statusCritical"), "text");
    assert.equal(propertyOf("accent"), "text");
    assert.equal(propertyOf("hairline"), "border");
  });
  test("name variables and utilities", () => {
    assert.equal(kebab("onAccentFill"), "on-accent-fill");
    assert.equal(roleVariable("textSecondary"), "--role-text-secondary");
    assert.equal(roleUtility("text"), "fg");
    assert.equal(roleUtility("textTertiary"), "fg-tertiary");
    assert.equal(roleUtility("surfaceCard"), "surface-card");
    assert.equal(roleUtility("ring"), null);
  });
  test("fall back to the plain variant", () => {
    assert.equal(valueFor("canvas", "darkHighContrast"), "longan-950");
    assert.equal(valueFor("textSecondary", "lightHighContrast"), "longan-900");
  });
  test("write CSS for each kind of value", () => {
    assert.equal(cssValue("longan-950"), "var(--color-longan-950)");
    assert.equal(cssValue({ token: "rambutan-100", alpha: 0.1 }), "color-mix(in oklab, var(--color-rambutan-100) 10%, transparent)");
    assert.equal(cssValue({ mix: ["longan-800", "longan-700"], weight: 0.1 }), "color-mix(in oklab, var(--color-longan-800) 90%, var(--color-longan-700))");
  });
  test("resolve to the painted colour, and refuse what they can't", () => {
    assert.equal(toHex(resolve(semanticColors.surfaceFloating.dark, theme)), "#2f2924");
    assert.equal(toHex(resolve(semanticColors.hairline.dark, theme, theme.colors.get("longan-950")!.oklch)), "#2b2723");
    assert.throws(() => resolve("guava-500", theme), /--color-guava-500, which doesn't exist/);
    assert.throws(() => resolve({ token: "rambutan-100", alpha: 0.1 }, theme), /needs a surface under it/);
  });
  test("stop a role that names a missing token, by name", () => {
    assert.doesNotThrow(() => assertRolesExist(theme));
    assert.throws(
      () => assertRolesExist(theme, { broken: { dark: "longan-950", light: { mix: ["longan-50", "guava-500"], weight: 0.5 } } }),
      /Role "broken" \(light\) names --color-guava-500, which doesn't exist\./,
    );
  });
  test("stop a role whose increased-contrast variant names a missing token", () => {
    for (const variant of ["darkHighContrast", "lightHighContrast"] as const) {
      assert.throws(
        () => assertRolesExist(theme, { broken: { dark: "longan-950", light: "longan-50", [variant]: { token: "guava-900", alpha: 0.5 } } }),
        new RegExp(`Role "broken" \\(${variant}\\) names --color-guava-900, which doesn't exist\\.`),
      );
    }
  });
});

describe("the tones", () => {
  test("are the seven fruits in the palette's order, and four of them have a meaning", () => {
    assert.deepEqual([...TONE_FRUITS], ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit"]);
    assert.deepEqual(Object.keys(tones), [...TONE_FRUITS]);
    assert.deepEqual(TONE_MEANINGS, { accent: "persimmon", normal: "pandan", warning: "durian", critical: "lychee" });
    assert.deepEqual(TONE_FLOORS, { softText: 4.5, ink: 4.5, inkOnSoft: 3 });
  });
  test("persimmon's is the accent's own colors and lychee's the danger's, part for part", () => {
    // A soft button and a badge of the same fruit must be one color, so the tone is the role, not a copy that can drift.
    assert.deepEqual(tones.persimmon, { soft: semanticColors.accentSoft, softText: semanticColors.accentSoftText, ink: semanticColors.accent });
    assert.deepEqual(tones.lychee, { soft: semanticColors.dangerSoft, softText: semanticColors.dangerSoftText, ink: semanticColors.statusCritical });
    assert.deepEqual(tones.pandan.ink, semanticColors.statusNormal);
    assert.deepEqual(tones.durian.ink, semanticColors.statusWarning);
  });
  test("follow one rule: 500 at 16% and 14% for the fill, 200 and 800 for its text, 400 and 700 for the ink", () => {
    for (const fruit of ["blueberry", "mangosteen", "pandan"] as const) {
      assert.deepEqual(tones[fruit], {
        soft: { dark: { token: `${fruit}-500`, alpha: 0.16 }, light: { token: `${fruit}-500`, alpha: 0.14 } },
        softText: { dark: `${fruit}-200`, light: `${fruit}-800`, darkHighContrast: `${fruit}-100`, lightHighContrast: `${fruit}-900` },
        ink: { dark: `${fruit}-400`, light: `${fruit}-700`, darkHighContrast: `${fruit}-300`, lightHighContrast: `${fruit}-800` },
      });
    }
  });
  test("leave the rule in four places, each for a reason the table gives", () => {
    assert.deepEqual(tones.lychee.soft.light, { token: "lychee-500", alpha: 0.12 });
    assert.equal(tones.persimmon.softText.lightHighContrast, "persimmon-950");
    assert.deepEqual(tones.durian.ink, { dark: "durian-400", light: "durian-800", darkHighContrast: "durian-300", lightHighContrast: "durian-900" });
    assert.deepEqual(tones.durian.softText, { dark: "durian-200", light: "durian-900", darkHighContrast: "durian-100", lightHighContrast: "durian-950" });
    assert.deepEqual(tones.dragonfruit.ink, { dark: "dragonfruit-300", light: "dragonfruit-700", darkHighContrast: "dragonfruit-200", lightHighContrast: "dragonfruit-800" });
  });
  test("are written as a plain table, with no call, so an app that never names a tone doesn't carry them", () => {
    // Pith's disk map imports the roles from this module. A table built by calling a function is code a bundler can't
    // prove safe to drop, and the page's script grew by 502 bytes carrying tones it never draws. With the roles read
    // off the role table it still grew by 129.
    const source = readFileSync(new URL("../src/lib/semantic.ts", import.meta.url), "utf8");
    const table = source.slice(source.indexOf("export const tones"), source.indexOf("};", source.indexOf("export const tones")));
    assert.ok(table.length > 200, "the tone table was not found");
    assert.equal(table.replace(/\/\/.*$/gm, "").includes("("), false, "the tone table calls something");
    // Reading a role off the role table is code too: a bundler keeps the read, since it can't know it does nothing.
    assert.equal(table.replace(/\/\/.*$/gm, "").includes("semanticColors"), false, "the tone table reads the role table");
    assert.doesNotMatch(source, /\bconst toneBy\b/);
  });
  test("name only tokens that exist", () => {
    for (const fruit of TONE_FRUITS) for (const part of ["soft", "softText", "ink"] as const) for (const appearance of APPEARANCES) {
      for (const token of tokensIn(valueOf(tones[fruit][part], appearance))) assert.ok(theme.colors.has(token), `${fruit} ${part} (${appearance}) names ${token}`);
    }
  });
});
