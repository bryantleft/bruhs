/**
 * The roles as CSS variables: dark on the root, light and follow-the-system by attribute, and increased contrast by
 * the system setting, or turned on or off by attribute. Written as plain blocks per appearance, because `light-dark()`
 * is newer than the oldest engine the theme supports.
 */
import { type Appearance, APPEARANCES, ringStrengths, type Role, semanticColors, type Tone, TONE_MEANINGS, tones } from "../../src/lib/semantic.ts";
import { cssValue, kebab, utilityOf, valueOf } from "./roles.ts";

const rings = (factor: number): string[] => ringStrengths.percents.map((percent) => `--ring-${percent}: ${Number((percent * factor).toFixed(4))}%;`);

function rule(selector: string, declarations: readonly string[], depth: number): string {
  const pad = "  ".repeat(depth);
  return `${pad}${selector} {\n${declarations.map((line) => `${pad}  ${line}`).join("\n")}\n${pad}}`;
}

const media = (query: string, rules: readonly string[]): string => `  @media ${query} {\n${rules.join("\n")}\n  }`;

/**
 * Two switches, each a percentage: `--appearance-light` is 100% where the appearance is light and 0% where it is dark,
 * and `--appearance-more` is 100% with increased contrast. A tone picks its colors by them. They are percentages, not
 * the empty custom properties of the usual trick, so no minifier can break them by taking out a space.
 */
const switches = (appearance: Appearance): string[] => [`--appearance-light: ${appearance.startsWith("light") ? "100%" : "0%"};`, `--appearance-more: ${appearance.endsWith("HighContrast") ? "100%" : "0%"};`];

/**
 * A value for each appearance as one color. A color-mix takes its first color whole where a switch is at 100% and its
 * second where it is at 0%, so two of them nested pick one of four. A value that increased contrast leaves alone asks
 * only whether it is light, and one that never changes asks nothing. `color-mix()` is as old as the roles' own rings.
 */
export function byAppearance(values: Record<Appearance, string>): string {
  const withMore = (more: string, plain: string): string => (more === plain ? plain : `color-mix(in oklab, ${more} var(--appearance-more), ${plain})`);
  const dark = withMore(values.darkHighContrast, values.dark);
  const light = withMore(values.lightHighContrast, values.light);
  return light === dark ? dark : `color-mix(in oklab, ${light} var(--appearance-light), ${dark})`;
}

/**
 * A tone as a utility: its three colors and a ring that is its ink at a ring strength. A part with the values of one
 * of the roles, in every appearance, is written as that role's variable, which already follows the appearance. The
 * first role in the table's order is taken: the accent's soft fill, not the chart's, which has the same values.
 */
function toneUtility(name: string, tone: Tone, table: Record<string, Role>): string {
  const picked = (part: Role): string => {
    const role = Object.keys(table).find((key) => APPEARANCES.every((appearance) => cssValue(valueOf(table[key], appearance)) === cssValue(valueOf(part, appearance))));
    if (role) return `var(--role-${kebab(role)})`;
    return byAppearance(Object.fromEntries(APPEARANCES.map((appearance) => [appearance, cssValue(valueOf(part, appearance))])) as Record<Appearance, string>);
  };
  const lines = [`--tone-soft: ${picked(tone.soft)};`, `--tone-soft-text: ${picked(tone.softText)};`, `--tone-ink: ${picked(tone.ink)};`, "--tone-ring: color-mix(in oklab, var(--tone-ink) var(--ring-20), transparent);"];
  // All of it inside one query for color-mix(). Written bare, Tailwind doubles each line with a guess at a fallback,
  // and its guess is the light value. A browser without color-mix() gets no tone, and a component its neutral look.
  return `@utility tone-${name} {\n  @supports (color: color-mix(in lab, red, red)) {\n${lines.map((line) => `    ${line}`).join("\n")}\n  }\n}`;
}

export function emitRolesCss(table: Record<string, Role> = semanticColors, toneTable: Record<string, Tone> = tones): string {
  const roles = Object.keys(table);
  // Roles either increased-contrast variant touches. Both blocks declare all of them, so neither leaks into the other:
  // under the system setting the root's dark block also matches a light root.
  const contrasted = roles.filter((role) => table[role].darkHighContrast !== undefined || table[role].lightHighContrast !== undefined);
  const declare = (list: readonly string[], appearance: Appearance): string[] => list.map((role) => `--role-${kebab(role)}: ${cssValue(valueOf(table[role], appearance))};`);

  // Every block restates the ring strengths, so an island never keeps the strengths of the island around it.
  // Every block restates the two switches too, so a tone reads the appearance of the nearest island.
  const dark = [...rings(1), ...switches("dark"), ...declare(roles, "dark")];
  const light = [...rings(1), ...switches("light"), ...declare(roles, "light")];
  const darkMore = [...rings(ringStrengths.highContrast), ...switches("darkHighContrast"), ...declare(contrasted, "darkHighContrast")];
  const lightMore = [...rings(ringStrengths.highContrast), ...switches("lightHighContrast"), ...declare(contrasted, "lightHighContrast")];
  // What turns increased contrast off again: the plain value of every role a variant touches.
  const darkStandard = [...rings(1), ...switches("dark"), ...declare(contrasted, "dark")];
  const lightStandard = [...rings(1), ...switches("light"), ...declare(contrasted, "light")];

  // Dark is the default, on the document's root and on the host of a shadow root that loads the theme. An island that
  // follows the system starts from dark too, so it never depends on what surrounds it.
  const darkByDefault = ':root, :host, [data-theme="dark"], [data-theme="system"]';
  // An element that follows the system is light where the system is, and on paper. Browsers disagree on the scheme
  // they report while printing, so print is named.
  const systemIsLight = "(prefers-color-scheme: light), print";

  /**
   * data-contrast, for previews and manual switches: on the root, where it reaches every island, or beside
   * data-theme. The root's reach sits in :where(), which counts for nothing, so an island's own attribute wins.
   */
  const byAttribute = (value: string, darkValues: readonly string[], lightValues: readonly string[]): string[] => {
    const own = `[data-contrast="${value}"]`;
    const fromRoot = `:where(:root${own})`;
    return [
      rule(`:root${own}, [data-theme="dark"]${own}, [data-theme="system"]${own}, ${fromRoot} [data-theme="dark"], ${fromRoot} [data-theme="system"]`, darkValues, 1),
      rule(`[data-theme="light"]${own}, ${fromRoot} [data-theme="light"]`, lightValues, 1),
      media(systemIsLight, [rule(`[data-theme="system"]${own}, ${fromRoot} [data-theme="system"]`, lightValues, 2)]),
    ];
  };

  const blocks = [
    rule(darkByDefault, ["color-scheme: dark;", ...dark], 1),
    rule('[data-theme="light"]', ["color-scheme: light;", ...light], 1),
    '  [data-theme="system"] { color-scheme: light dark; }',
    media(systemIsLight, [rule('[data-theme="system"]', light, 2)]),
    media("print", ['    [data-theme="system"] { color-scheme: light; }']),
    // The system setting. The default block also matches a light root, so the light block follows it.
    media("(prefers-contrast: more)", [rule(darkByDefault, darkMore, 2), rule('[data-theme="light"]', lightMore, 2)]),
    media("(prefers-contrast: more) and (prefers-color-scheme: light), print and (prefers-contrast: more)", [rule('[data-theme="system"]', lightMore, 2)]),
    // The attribute comes after the system setting, so either value overrides it.
    ...byAttribute("more", darkMore, lightMore),
    ...byAttribute("standard", darkStandard, lightStandard),
  ];

  const utilities = roles.flatMap((role) => {
    const utility = utilityOf(role, table[role]);
    return utility ? [`  --color-${utility}: var(--role-${kebab(role)});`] : [];
  });

  return `/* Generated by bruhs-theme-tokens from src/lib/semantic.ts. Change the roles there and regenerate. */
@layer base {
${blocks.join("\n\n")}
}

/* Utilities read the role variables directly, so an app's own --color-* of the same name changes only its utilities. */
@theme inline {
${utilities.join("\n")}
}

/*
 * Tones: a fruit as four colors. A class sets them and a component reads them: \`badge tone-pandan\`. Each is a
 * utility, so a stylesheet carries only the tones its pages name. A tone named for a meaning is its fruit's.
 */
${[...Object.entries(toneTable), ...Object.entries(TONE_MEANINGS).flatMap(([meaning, fruit]) => (toneTable[fruit] ? [[meaning, toneTable[fruit]] as const] : []))].map(([name, tone]) => toneUtility(name, tone, table)).join("\n")}
`;
}
