/** Holds every pair in `contrastChecks` to its floor, in all four appearances. */
import { contrast } from "../../src/lib/oklch.ts";
import { APPEARANCES, type ContrastCheck, contrastChecks, type Role, semanticColors } from "../../src/lib/semantic.ts";
import { resolve, valueOf } from "./roles.ts";
import type { Theme } from "./theme.ts";

export interface ContrastResult {
  readonly count: number;
  readonly failures: readonly string[];
}

/**
 * Paints each pair the way it is seen: the surface over the canvas, the fill over the surface, the ink over that.
 * Alpha colours composite in gamma-encoded sRGB, as a browser does it.
 */
export function runContrastChecks(theme: Theme, roles: Record<string, Role> = semanticColors, checks: readonly ContrastCheck[] = contrastChecks): ContrastResult {
  const failures: string[] = [];
  let count = 0;
  for (const appearance of APPEARANCES) {
    const canvas = resolve(valueOf(roles.canvas, appearance), theme);
    for (const check of checks) {
      for (const surfaceName of check.surfaces) {
        const surface = resolve(valueOf(roles[surfaceName], appearance), theme, canvas);
        const ground = check.on ? resolve(valueOf(roles[check.on], appearance), theme, surface) : surface;
        const ratio = contrast(resolve(valueOf(roles[check.ink], appearance), theme, ground), ground);
        count += 1;
        if (ratio < check.min) {
          const where = check.on ? `${check.on} over ${surfaceName}` : surfaceName;
          failures.push(`${check.ink} on ${where} (${appearance}) is ${ratio.toFixed(2)}:1; it needs ${check.min}:1.`);
        }
      }
    }
  }
  return { count, failures };
}
