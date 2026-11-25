import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertRolesExist, cssValue, kebab, propertyOf, resolve, roleUtility, roleVariable, tokensIn, valueFor } from "../scripts/lib/roles.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { toHex } from "../src/lib/oklch.ts";
import { type RoleValue, semanticColors, type SemanticColor } from "../src/lib/semantic.ts";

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
