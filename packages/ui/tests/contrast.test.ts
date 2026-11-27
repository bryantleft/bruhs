import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { runContrastChecks, runRowChecks, runToneChecks } from "../scripts/lib/contrast.ts";
import { resolve, valueFor } from "../scripts/lib/roles.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { contrast } from "../src/lib/oklch.ts";
import { APPEARANCES, type Appearance, type ContrastCheck, contrastChecks, type Role, type SemanticColor, semanticColors, surfaceRoles, TONE_FLOORS, tones } from "../src/lib/semantic.ts";

const theme = readTheme();

test("every pair passes in every appearance", () => {
  assert.deepEqual(runContrastChecks(theme), { count: 384, failures: [] });
});

test("there are 96 pairs per appearance", () => {
  assert.equal(contrastChecks.reduce((n, c) => n + c.surfaces.length, 0), 96);
});

test("today's floating tone is caught", () => {
  const roles = { ...semanticColors, surfaceFloating: { dark: "longan-700", light: "rambutan-50" } };
  const { failures } = runContrastChecks(theme, roles);
  assert.ok(failures.includes("textSecondary on surfaceFloating (dark) is 3.15:1; it needs 4.5:1."));
  assert.ok(failures.includes("textTertiary on surfaceFloating (dark) is 2.44:1; it needs 4.5:1."));
});

test("a pair that fails in one appearance is reported for that appearance alone", () => {
  // Ink that reads in three appearances and is the canvas's own colour in the fourth.
  const reads: Role = { dark: "rambutan-100", light: "longan-950", darkHighContrast: "rambutan-100", lightHighContrast: "longan-950" };
  const onCanvas: ContrastCheck[] = [{ ink: "text", on: null, surfaces: ["canvas"], min: 4.5 }];
  for (const appearance of APPEARANCES) {
    const roles = { ...semanticColors, text: { ...reads, [appearance]: appearance.startsWith("dark") ? "longan-950" : "longan-50" } };
    assert.deepEqual(runContrastChecks(theme, roles, onCanvas), { count: 4, failures: [`text on canvas (${appearance}) is 1.00:1; it needs 4.5:1.`] });
  }
});

test("ink is measured against the fill it sits on, not the surface under the fill", () => {
  // An opaque fill of the text's own colour: unreadable on the fill, fine on the canvas under it.
  const roles = { ...semanticColors, fillHover: { dark: semanticColors.text.dark, light: semanticColors.text.light } };
  const { failures } = runContrastChecks(theme, roles, [{ ink: "text", on: "fillHover", surfaces: ["canvas"], min: 4.5 }]);
  assert.deepEqual(failures.map((failure) => failure.slice(0, failure.indexOf(" is "))), APPEARANCES.map((appearance) => `text on fillHover over canvas (${appearance})`));
});

test("a see-through surface is painted over the canvas of its own appearance", () => {
  // A clear surface shows the canvas: pale ink reads on the dark canvas and is lost on the light one.
  const clear = { token: "longan-950", alpha: 0 };
  const roles = { ...semanticColors, well: { dark: clear, light: clear }, text: { dark: "longan-50", light: "longan-50" } };
  const { failures } = runContrastChecks(theme, roles, [{ ink: "text", on: null, surfaces: ["well"], min: 4.5 }]);
  assert.deepEqual(failures, ["text on well (light) is 1.00:1; it needs 4.5:1.", "text on well (lightHighContrast) is 1.00:1; it needs 4.5:1."]);
});

test("the critical colour is held to the text floor on every surface", () => {
  // It is text as well as a mark: an error under a field, and a destructive menu row at rest.
  const held = contrastChecks.filter((check) => check.ink === "statusCritical" && check.on === null);
  assert.deepEqual(held.map((check) => check.min), [4.5]);
  assert.deepEqual([...held[0].surfaces], [...surfaceRoles]);
});

test("soft text loses no contrast on its hover fill when contrast is increased", () => {
  // The hover fill grows stronger with increased contrast, which pulls it toward its text. The text moves a step
  // further to make that up, so the setting never makes a hovered soft button or a destructive row harder to read.
  const lowest = (text: SemanticColor, fill: SemanticColor, appearance: Appearance): number => {
    const canvas = resolve(valueFor("canvas", appearance), theme);
    return Math.min(...surfaceRoles.map((name) => {
      const ground = resolve(valueFor(fill, appearance), theme, resolve(valueFor(name, appearance), theme, canvas));
      return contrast(resolve(valueFor(text, appearance), theme, ground), ground);
    }));
  };
  for (const [text, fill] of [["accentSoftText", "accentSoftHover"], ["dangerSoftText", "dangerSoftHover"]] as const) {
    for (const scheme of ["dark", "light"] as const) {
      const plain = lowest(text, fill, scheme);
      const more = lowest(text, fill, `${scheme}HighContrast`);
      assert.ok(more >= plain, `${text} on ${fill} (${scheme}) is ${more.toFixed(2)}:1 with increased contrast and ${plain.toFixed(2)}:1 without`);
    }
  }
});

test("a soft button stays readable inside a highlighted row", () => {
  // Two see-through fills stack there: the button's over the row's. The pairs in contrastChecks paint one fill on a
  // surface, so this stack is held here, at rest and hovered, in every appearance.
  for (const appearance of APPEARANCES) {
    const canvas = resolve(valueFor("canvas", appearance), theme);
    for (const [text, fills] of [["accentSoftText", ["accentSoft", "accentSoftHover"]], ["dangerSoftText", ["dangerSoft", "dangerSoftHover"]]] as const) {
      for (const fill of fills) for (const row of ["fillHover", "selection", "dangerSoftHover"] as const) for (const name of surfaceRoles) {
        const under = resolve(valueFor(row, appearance), theme, resolve(valueFor(name, appearance), theme, canvas));
        const ground = resolve(valueFor(fill, appearance), theme, under);
        const ratio = contrast(resolve(valueFor(text, appearance), theme, ground), ground);
        assert.ok(ratio >= 4.5, `${text} on ${fill} over ${row} over ${name} (${appearance}) is ${ratio.toFixed(2)}:1`);
      }
    }
  }
});

test("every tone holds its three floors on every surface, in every appearance", () => {
  // Seven fruits, four appearances, five surfaces, three pairs: the text on the soft fill, the ink on the surface, and
  // the ink on its own soft fill.
  assert.deepEqual(runToneChecks(theme), { count: 420, failures: [] });
});

test("a tone's ink that is too dark for a raised surface is caught, by name", () => {
  // Dragonfruit's 400 is the rule's step, and the one exception the rule needed in dark.
  const dim = { ...tones, dragonfruit: { ...tones.dragonfruit, ink: { ...tones.dragonfruit.ink, dark: "dragonfruit-400" } } };
  const { count, failures } = runToneChecks(theme, dim);
  assert.equal(count, 420);
  assert.deepEqual(failures.filter((line) => line.includes("surfaceFloating")), ["dragonfruit's ink on surfaceFloating (dark) is 4.04:1; it needs 4.5:1."]);
  assert.ok(failures.every((line) => line.startsWith("dragonfruit's ink on ") && line.includes("(dark)")), failures.join("\n"));
});

test("a tone's soft text is measured on its own fill over the surface, not on the surface", () => {
  // A fill as strong as the text: unreadable on the fill, fine on the canvas under it.
  const flat = { ...tones, pandan: { ...tones.pandan, soft: { dark: "pandan-200", light: "pandan-800" } } };
  const { failures } = runToneChecks(theme, flat);
  assert.ok(failures.includes("pandan's soft text on its fill over canvas (dark) is 1.00:1; it needs 4.5:1."), failures.slice(0, 4).join("\n"));
});

test("a badge inside a row reads: its words on its fill, over a highlighted, a chosen and a destructive row", () => {
  // A badge in a row takes the stronger of its two colors: the primary text when it is neutral, and its soft text
  // when it has a tone, on its soft fill or straight on the row when it is an outline.
  // 4 appearances, 5 surfaces, 3 kinds of row, and 1 neutral pair and 2 for each of 7 fruits.
  assert.deepEqual(runRowChecks(theme), { count: 4 * 5 * 3 * (1 + 7 * 2), failures: [] });
});

test("the row check fails a neutral badge left in secondary text, as it was at first", () => {
  const { failures } = runRowChecks(theme, undefined, { ...semanticColors, text: semanticColors.textSecondary });
  assert.ok(failures.includes("a neutral badge's words on its fill in a chosen row over surfaceFloating (dark) is 4.17:1; it needs 4.5:1."), failures.slice(0, 3).join(" | "));
  assert.ok(failures.some((line) => line.includes("in a highlighted row over surfaceFloating (dark) is 4.43:1")));
});

test("the row check fails an outline badge left in its ink", () => {
  const inked = Object.fromEntries(Object.entries(tones).map(([fruit, tone]) => [fruit, { ...tone, softText: tone.ink }]));
  const { failures } = runRowChecks(theme, inked);
  assert.ok(failures.includes("lychee's soft text on a chosen row over surfaceFloating (dark) is 3.27:1; it needs 4.5:1."), failures.slice(0, 3).join(" | "));
});

describe("an alert", () => {
  const css = readFileSync(new URL("../src/styles/components.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/\n  (\.alert[^{]*)\{([^}]*)\}/g)].map((match) => match[2]).join("\n");

  test("reads the four colors a tone sets and no other, so the tone check's pairs are its pairs", () => {
    // Its words are the soft text on the soft fill, held at 4.5:1, and its icon the ink on it, held at 3:1.
    assert.deepEqual([...new Set(rules.match(/--tone-[a-z-]+/g))].toSorted(), ["--tone-ink", "--tone-ring", "--tone-soft", "--tone-soft-text"]);
    assert.equal(TONE_FLOORS.softText, 4.5);
    assert.equal(TONE_FLOORS.inkOnSoft, 3);
  });
  test("with no tone its words read on the plain fill, on every surface in all four appearances", () => {
    // The token table holds the tertiary text there. An alert's words are the secondary text, and its title the text.
    assert.deepEqual([...new Set(rules.match(/var\(--role-[a-z-]+/g))].toSorted(), ["var(--role-fill", "var(--role-ring", "var(--role-text", "var(--role-text-secondary"]);
    const checks = (["text", "textSecondary"] as const).map((ink) => ({ ink, on: "fill" as const, surfaces: surfaceRoles, min: 4.5 as const }));
    const result = runContrastChecks(theme, semanticColors, checks);
    assert.equal(result.count, 2 * surfaceRoles.length * 4);
    assert.deepEqual(result.failures, []);
  });
});
