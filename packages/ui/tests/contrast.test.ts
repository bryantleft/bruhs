import assert from "node:assert/strict";
import { test } from "node:test";
import { runContrastChecks } from "../scripts/lib/contrast.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { contrastChecks, semanticColors } from "../src/lib/semantic.ts";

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
