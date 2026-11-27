/** The theme's component classes, and the section of the site that shows each. */

/** Class names in `components.css`, in order and once each. The forced-colors block only restyles them. */
export function classesIn(css: string): string[] {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const end = plain.indexOf("@media (forced-colors: active)");
  return [...new Set([...(end < 0 ? plain : plain.slice(0, end)).matchAll(/\.([a-z][a-z0-9-]*)/g)].map((match) => match[1]))];
}

const at = (address: string, ...names: string[]): [string, string][] => names.map((name) => [name, address]);

/** Where each class is shown: a page and one of its sections. A test holds this to the theme's own list. */
export const CLASS_PAGES: Readonly<Record<string, string>> = Object.fromEntries([
  ...at("/buttons#tones", "btn", "btn-primary", "btn-soft", "btn-outline", "btn-ghost", "btn-danger", "btn-soft-danger"),
  ...at("/buttons#sizes-and-states", "btn-sm"),
  ...at("/buttons#with-icons", "btn-icon"),
  ...at("/forms#field", "field", "field-help", "field-error"),
  ...at("/forms#text-input", "input", "input-sm"),
  ...at("/forms#select", "select", "select-sm"),
  ...at("/forms#checkbox", "checkbox", "choice"),
  ...at("/forms#radio", "radio"),
  ...at("/forms#toggle", "toggle"),
  ...at("/forms#segmented-control", "segmented", "segmented-item"),
  ...at("/surfaces#hierarchy", "surface-panel", "surface-card", "surface-floating", "surface-modal", "surface-well", "surface-interactive"),
  ...at("/overlays#dialog", "dialog"),
  ...at("/overlays#sheet", "sheet"),
  ...at("/overlays#menu", "popover", "menu-item", "menu-item-danger"),
  ...at("/overlays#tooltip", "tooltip"),
  ...at("/overlays#command-palette", "palette", "palette-field", "palette-list", "palette-heading", "palette-status", "palette-keys"),
  ...at("/code#keys", "kbd"),
  ...at("/code#code-block", "code-block"),
  ...at("/code#inline-code", "code-inline"),
  ...at("/feedback#alert", "alert", "alert-title"),
  ...at("/feedback#toast", "toast", "toaster"),
  ...at("/feedback#progress-and-meter", "progress", "meter"),
  ...at("/feedback#skeleton", "skeleton"),
  ...at("/feedback#spinner", "spinner"),
  ...at("/feedback#empty-state", "empty-state"),
  ...at("/dither#rule", "dither-rule"),
  ...at("/dither#level-meter", "braille-meter"),
  ...at("/typography#long-text", "prose", "prose-sm"),
  ...at("/badges#soft", "badge"),
  ...at("/badges#outline", "badge-outline"),
  ...at("/navigation#link", "link", "link-quiet"),
  ...at("/navigation#tabs", "tabs", "tab"),
  ...at("/navigation#breadcrumb", "breadcrumb"),
  ...at("/navigation#disclosure", "disclosure", "disclosure-group"),
  ...at("/tables#table", "table", "table-hover", "table-compact"),
]);

/**
 * The utilities a page lists by name that are no component and no token: the named animations and the tones. They are
 * read from the theme's stylesheets, so a new one that has no page stops the build.
 */
export function utilitiesIn(css: string): string[] {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/@utility (animate-[a-z]+-(?:in|out)|tone-[a-z]+) \{/g)].map((match) => match[1]);
}

const ANIMATIONS = ["fade", "rise", "drop", "pop"].flatMap((name) => [`animate-${name}-in`, `animate-${name}-out`]);
const TONES = ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit", "accent", "normal", "warning", "critical", "none"].map((name) => `tone-${name}`);

/** Where each of those is shown. Each has a button of its own name on its page. */
export const UTILITY_PAGES: Readonly<Record<string, string>> = Object.fromEntries([...ANIMATIONS.map((name) => [name, `/motion#${name}`]), ...TONES.map((name) => [name, `/roles#${name}`])]);
