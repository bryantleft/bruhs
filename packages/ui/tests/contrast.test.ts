import assert from "node:assert/strict";
import { test } from "node:test";
import { runContrastChecks } from "../scripts/lib/contrast.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { APPEARANCES, type ContrastCheck, contrastChecks, type Role, semanticColors, surfaceRoles } from "../src/lib/semantic.ts";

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
