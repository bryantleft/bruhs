/**
 * The tokens as one JSON file, for tools that can't read the stylesheet: the docs site's tables and anything outside
 * the package. This is the package's own shape, not the Design Tokens Community Group format, and may change until 1.0.
 */
import { toHex, toRgb } from "../../src/lib/oklch.ts";
import { ringStrengths, type Role, semanticColors, TONE_MEANINGS, tones } from "../../src/lib/semantic.ts";
import { kebab, propertyOf, utilityOf } from "./roles.ts";
import type { Theme } from "./theme.ts";

export function emitTokensJson(theme: Theme, version: string): string {
  const colors = Object.fromEntries(
    [...theme.colors].map(([name, { value, oklch }]) => [
      name,
      { value, oklch: [oklch.l, oklch.c, oklch.h], hex: toHex(oklch), p3: toRgb(oklch, "p3").map((v) => Number(v.toFixed(5))) },
    ]),
  );
  const roles = Object.fromEntries(
    Object.entries(semanticColors as Record<string, Role>).map(([name, { internal, ...values }]) => [
      name,
      {
        variable: `--role-${kebab(name)}`,
        utility: utilityOf(name, { internal, ...values }),
        internal: internal === true,
        ...(internal ? {} : { property: propertyOf(name) }),
        ...values,
      },
    ]),
  );
  const json = JSON.stringify(
    { version, colors, roles, tones, toneMeanings: TONE_MEANINGS, rings: ringStrengths, radius: theme.radius, duration: theme.duration, ease: theme.ease, type: theme.type, font: theme.font, layer: theme.layer },
    null,
    2,
  );
  // Keep each short list on one line, so a colour is one row of a diff.
  return `${json.replace(/\[\n\s+([^[\]{}]*?)\n\s+\]/g, (_, items: string) => `[${items.split(/,\n\s+/).join(", ")}]`)}\n`;
}
