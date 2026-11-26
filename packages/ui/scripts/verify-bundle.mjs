#!/usr/bin/env node
/**
 * Fails when a class the docs promise compiles to nothing. Tailwind drops unknown
 * utilities silently, which is how `duration-fast` shipped without any CSS behind it.
 * Run after `pnpm build`, against the precompiled bundle.
 */
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../dist/bruhs.css", import.meta.url), "utf8");

const expected = [
  ...["blink", "fast", "standard", "slow", "bloom"].map((d) => `duration-${d}`),
  ...["standard", "entrance", "exit", "bloom"].map((e) => `ease-${e}`),
  ...["raised", "sticky", "overlay", "modal", "popover", "toast", "tooltip"].map((z) => `z-${z}`),
  ...["seed", "grape", "lychee", "mango", "pomelo", "orb"].map((r) => `rounded-${r}`),
  ...["display-lg", "h1", "body", "body-sm", "label", "label-sm", "code", "button", "callout", "eyebrow"].map(
    (t) => `text-${t}`,
  ),
  "bg-persimmon-500",
  "inset-ring-persimmon-400",
  ...["bg-canvas", "text-fg", "text-fg-secondary", "border-hairline", "bg-surface-floating", "bg-fill-hover", "inset-ring-accent"],
  ...["btn", "btn-primary", "btn-soft", "btn-outline", "btn-ghost", "btn-danger", "btn-soft-danger", "btn-sm", "btn-icon"],
  ...["input", "surface-panel", "surface-card", "surface-floating", "surface-modal", "surface-well", "surface-interactive"],
  ...["dialog", "popover", "menu-item", "menu-item-danger", "tooltip", "kbd", "code-block", "code-inline", "spinner"],
  ...["segmented", "segmented-item", "empty-state"],
  ...["dither-rule", "braille-meter"],
  ...["italic", "not-italic"],
  ...["prose", "prose-sm"],
  ...["ss01", "ss02", "ss03", "ss04", "ss05", "ss06", "ss07", "ss08", "ss09", "ligatures", "ligatures-none"].map((set) => `font-${set}`),
];

const missing = expected.filter((name) => !new RegExp(`\\.${name}(?![\\w-])`).test(css));
if (missing.length) {
  console.error(`dist/bruhs.css is missing ${missing.length} documented class(es): ${missing.join(", ")}`);
  console.error("Check the token namespace Tailwind reads for that utility, or the bundle.css safelist.");
  process.exit(1);
}

// What the docs promise that isn't a class: rules inside a media query or behind an attribute.
const promised = {
  "the forced-colours rules": "@media (forced-colors:active){.btn-primary",
  'data-contrast="standard"': ":root[data-contrast=standard]",
  "light on paper for a page that follows the system": "@media (prefers-color-scheme:light),print{[data-theme=system]",
  "the outline utility for forced colours": ".forced-colors\\:outline{",
  "the outline offset utility for forced colours": ".forced-colors\\:-outline-offset-1{",
  "the system colour utility for a mark in forced colours": ".forced-colors\\:bg-\\[CanvasText\\]{",
  "the extended fonts beside the bundle": "url(./fonts/extended/MonaspaceNeonVariable.woff2)",
  "a range on the extended fonts, so a page fetches one only for a character it needs": "unicode-range:U+129,",
};
const dropped = Object.entries(promised).filter(([, needle]) => !css.includes(needle)).map(([name]) => name);
if (dropped.length) {
  console.error(`dist/bruhs.css is missing ${dropped.join(", ")}`);
  process.exit(1);
}
// The bundle holds the theme's font rules, which load from /fonts/, and then its own, which load from beside it. A
// browser uses the last rule that covers a character, so the bundle's must all come after the theme's.
if (css.lastIndexOf("url(/fonts/") > css.indexOf("url(./fonts/")) {
  console.error("dist/bruhs.css has a font rule that loads from /fonts/ after one that loads from ./fonts/. Import fonts-bundle.css straight after index.css in bundle.css.");
  process.exit(1);
}
// Within each set, a file with a range comes after every file without one, or the file without would draw its characters.
for (const prefix of ["url(/fonts/", "url(./fonts/"]) {
  if (css.lastIndexOf(`${prefix}Monaspace`) > css.indexOf(`${prefix}extended/`)) {
    console.error(`dist/bruhs.css has a main font rule (${prefix}Monaspace…) after an extended one. The extended rules must come last.`);
    process.exit(1);
  }
}

console.log(`verify-bundle: all ${expected.length} documented classes compile, with ${Object.keys(promised).length} rules that aren't classes`);
