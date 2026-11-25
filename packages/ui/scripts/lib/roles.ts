/** What every writer needs to know about a role: its names, its value per appearance, and the colour it paints. */
import { mix, type Oklch, over } from "../../src/lib/oklch.ts";
import { APPEARANCES, type Appearance, type Role, type RoleValue, type SemanticColor, semanticColors } from "../../src/lib/semantic.ts";
import type { Theme } from "./theme.ts";

export const kebab = (name: string): string => name.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);

export const roleVariable = (role: SemanticColor): string => `--role-${kebab(role)}`;

/** The name a role's Tailwind utilities use, or null for an internal role. Text roles are `fg`: `text-text` reads badly. */
export function utilityOf(name: string, spec: Role): string | null {
  return spec.internal ? null : kebab(name).replace(/^text(?=-|$)/, "fg");
}

export const roleUtility = (role: SemanticColor): string | null => utilityOf(role, semanticColors[role]);

const PAINTS_TEXT = new Set(["accent", "statusNormal", "statusWarning", "statusCritical"]);

/** The property a role most often colours, for anything that must offer one whole class: `bg-canvas`, `text-fg`. */
export function propertyOf(name: string): "bg" | "text" | "border" {
  if (name === "hairline") return "border";
  return /^text|Text$|^on[A-Z]/.test(name) || PAINTS_TEXT.has(name) ? "text" : "bg";
}

/** A role's value in an appearance, falling back to its plain dark or light value. */
export function valueOf(spec: Role, appearance: Appearance): RoleValue {
  return spec[appearance] ?? spec[appearance.startsWith("dark") ? "dark" : "light"];
}

export function valueFor(role: SemanticColor, appearance: Appearance): RoleValue {
  return valueOf(semanticColors[role], appearance);
}

/** The palette tokens a value names. */
export function tokensIn(value: RoleValue): string[] {
  if (typeof value === "string") return [value];
  return "mix" in value ? [...value.mix] : [value.token];
}

const percent = (fraction: number): string => `${Number((fraction * 100).toFixed(4))}%`;

export function cssValue(value: RoleValue): string {
  if (typeof value === "string") return `var(--color-${value})`;
  if ("mix" in value) return `color-mix(in oklab, var(--color-${value.mix[0]}) ${percent(1 - value.weight)}, var(--color-${value.mix[1]}))`;
  return `color-mix(in oklab, var(--color-${value.token}) ${percent(value.alpha)}, transparent)`;
}

/** The opaque colour a value paints. An alpha value is painted over `under`. */
export function resolve(value: RoleValue, theme: Theme, under?: Oklch): Oklch {
  const color = (token: string): Oklch => {
    const found = theme.colors.get(token);
    if (!found) throw new Error(`Role value names --color-${token}, which doesn't exist.`);
    return found.oklch;
  };
  if (typeof value === "string") return color(value);
  if ("mix" in value) return mix(color(value.mix[0]), color(value.mix[1]), value.weight);
  if (!under) throw new Error("An alpha colour needs a surface under it.");
  return over(color(value.token), value.alpha, under);
}

/** Stops at the first role that names a token the theme doesn't have, before anything is written from it. */
export function assertRolesExist(theme: Theme, roles: Record<string, Role> = semanticColors): void {
  for (const [name, spec] of Object.entries(roles)) {
    for (const appearance of APPEARANCES) {
      const value = spec[appearance];
      if (value === undefined) continue;
      for (const token of tokensIn(value)) {
        if (!theme.colors.has(token)) throw new Error(`Role "${name}" (${appearance}) names --color-${token}, which doesn't exist.`);
      }
    }
  }
}
