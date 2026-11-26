/** Holds every pair in `contrastChecks` to its floor, in all four appearances. */
import { contrast } from "../../src/lib/oklch.ts";
import { APPEARANCES, type ContrastCheck, contrastChecks, type Role, semanticColors, surfaceRoles, type Tone, TONE_FLOORS, tones } from "../../src/lib/semantic.ts";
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

/**
 * Holds every tone to its three floors, on every surface in all four appearances: its soft text on its own fill, its
 * ink on the surface, and its ink on its own fill, where it is a mark.
 */
export function runToneChecks(theme: Theme, table: Record<string, Tone> = tones, roles: Record<string, Role> = semanticColors): ContrastResult {
  const failures: string[] = [];
  let count = 0;
  for (const appearance of APPEARANCES) {
    const canvas = resolve(valueOf(roles.canvas, appearance), theme);
    for (const [fruit, tone] of Object.entries(table)) {
      for (const surfaceName of surfaceRoles) {
        const surface = resolve(valueOf(roles[surfaceName], appearance), theme, canvas);
        const fill = resolve(valueOf(tone.soft, appearance), theme, surface);
        const pairs: readonly (readonly [string, number, number])[] = [
          [`${fruit}'s soft text on its fill over ${surfaceName}`, contrast(resolve(valueOf(tone.softText, appearance), theme, fill), fill), TONE_FLOORS.softText],
          [`${fruit}'s ink on ${surfaceName}`, contrast(resolve(valueOf(tone.ink, appearance), theme, surface), surface), TONE_FLOORS.ink],
          [`${fruit}'s ink on its own fill over ${surfaceName}`, contrast(resolve(valueOf(tone.ink, appearance), theme, fill), fill), TONE_FLOORS.inkOnSoft],
        ];
        for (const [what, ratio, min] of pairs) {
          count += 1;
          if (ratio < min) failures.push(`${what} (${appearance}) is ${ratio.toFixed(2)}:1; it needs ${min}:1.`);
        }
      }
    }
  }
  return { count, failures };
}

/** The fills a row takes when it is highlighted, chosen, or a destructive row that is either. */
const ROW_FILLS = [["a highlighted", "fillHover"], ["a chosen", "selection"], ["a destructive", "dangerSoftHover"]] as const;

/**
 * Holds a badge inside a row that is highlighted or chosen. There it takes the stronger of its two colors: the primary
 * text on its fill when it is neutral, and its soft text when it has a tone, on its soft fill or, as an outline,
 * straight on the row. Each is painted as it is seen: the surface, the row's fill over it, the badge's fill over that.
 */
export function runRowChecks(theme: Theme, table: Record<string, Tone> = tones, roles: Record<string, Role> = semanticColors): ContrastResult {
  const failures: string[] = [];
  let count = 0;
  for (const appearance of APPEARANCES) {
    const canvas = resolve(valueOf(roles.canvas, appearance), theme);
    for (const surfaceName of surfaceRoles) {
      const surface = resolve(valueOf(roles[surfaceName], appearance), theme, canvas);
      for (const [rowName, rowRole] of ROW_FILLS) {
        const row = resolve(valueOf(roles[rowRole], appearance), theme, surface);
        const where = `in ${rowName} row over ${surfaceName}`;
        const plain = resolve(valueOf(roles.fill, appearance), theme, row);
        const pairs: (readonly [string, number])[] = [[`a neutral badge's words on its fill ${where}`, contrast(resolve(valueOf(roles.text, appearance), theme, plain), plain)]];
        for (const [fruit, tone] of Object.entries(table)) {
          const soft = resolve(valueOf(tone.soft, appearance), theme, row);
          pairs.push([`${fruit}'s soft text on its fill ${where}`, contrast(resolve(valueOf(tone.softText, appearance), theme, soft), soft)]);
          pairs.push([`${fruit}'s soft text on ${rowName} row over ${surfaceName}`, contrast(resolve(valueOf(tone.softText, appearance), theme, row), row)]);
        }
        for (const [what, ratio] of pairs) {
          count += 1;
          if (ratio < TONE_FLOORS.softText) failures.push(`${what} (${appearance}) is ${ratio.toFixed(2)}:1; it needs ${TONE_FLOORS.softText}:1.`);
        }
      }
    }
  }
  return { count, failures };
}
