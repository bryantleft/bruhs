#!/usr/bin/env node
/**
 * Fails when a colour token can't be shown faithfully or a semantic role stops being readable:
 * every token must fit Display P3, every role must name real tokens, and every pair in
 * `contrastChecks` (src/lib/semantic.ts) must keep its floor in all four appearances.
 */
import { inGamut } from "../src/lib/oklch.ts";
import { semanticColors } from "../src/lib/semantic.ts";
import { runContrastChecks } from "./lib/contrast.ts";
import { assertRolesExist } from "./lib/roles.ts";
import { readTheme } from "./lib/theme.ts";

const theme = readTheme();
const problems = [];

for (const [name, color] of theme.colors) {
  if (!inGamut(color.oklch, "p3")) problems.push(`--color-${name} is outside Display P3; lower its chroma (packages/ui/src/lib/oklch.ts fitChroma finds the limit).`);
}

let checked = 0;
try {
  assertRolesExist(theme);
  const { count, failures } = runContrastChecks(theme);
  checked = count;
  problems.push(...failures);
} catch (error) {
  problems.push(error.message);
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`verify-tokens: ${theme.colors.size} colours fit Display P3; ${Object.keys(semanticColors).length} roles resolve; ${checked} contrast checks pass`);
