#!/usr/bin/env node
/**
 * Fails when a colour token can't be shown faithfully or a semantic role stops being readable:
 * every token must fit Display P3, every role must name real tokens, and roles with a
 * `minContrast` must keep it on every background role (`canvas`, `surface`).
 */
import { contrast, inGamut } from "../src/lib/oklch.ts";
import { backgroundRoles, semanticColors } from "../src/lib/semantic.ts";
import { assertRolesExist } from "./lib/roles.ts";
import { readTheme } from "./lib/theme.ts";

const theme = readTheme();
const problems = [];

for (const [name, color] of theme.colors) {
  if (!inGamut(color.oklch, "p3")) problems.push(`--color-${name} is outside Display P3; lower its chroma (packages/ui/src/lib/oklch.ts fitChroma finds the limit).`);
}

try {
  assertRolesExist(theme);
} catch (error) {
  problems.push(error.message);
}

for (const [role, spec] of Object.entries(semanticColors)) {
  for (const appearance of ["dark", "light", "darkHighContrast", "lightHighContrast"]) {
    const ref = spec[appearance];
    // Only plain tokens are checked here; alpha and mixed values need a surface under them.
    if (!spec.minContrast || typeof ref !== "string") continue;
    const token = theme.colors.get(ref)?.oklch;
    if (!token) continue;
    for (const background of backgroundRoles) {
      const surface = semanticColors[background][appearance] ?? semanticColors[background][appearance.startsWith("dark") ? "dark" : "light"];
      const ratio = contrast(token, theme.colors.get(surface).oklch);
      if (ratio < spec.minContrast) problems.push(`semantic role "${role}" (${appearance}) is ${ratio.toFixed(2)}:1 on ${background} (--color-${surface}); it needs ${spec.minContrast}:1.`);
    }
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`verify-tokens: ${theme.colors.size} colours fit Display P3; ${Object.keys(semanticColors).length} semantic roles resolve and meet their contrast`);
