#!/usr/bin/env node
/**
 * Fails when a class the docs promise compiles to nothing. Tailwind drops unknown
 * utilities silently, which is how `duration-fast` shipped without any CSS behind it.
 * Run after `pnpm build`, against the precompiled bundle.
 */
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { shipped } from "./script-file.mjs";

const css = readFileSync(new URL("../dist/bruhs.css", import.meta.url), "utf8");

// The optional script ships as one file, which is the module without its comments. It is held to 6 KB compressed:
// every page that loads it pays that, whatever it uses.
const SCRIPT_LIMIT = 6144;
const script = readFileSync(new URL("../dist/bruhs.js", import.meta.url));
if (script.toString() !== shipped(readFileSync(new URL("../src/script/index.mjs", import.meta.url), "utf8"))) {
  console.error("dist/bruhs.js is not what src/script/index.mjs ships as. Run scripts/build-script.mjs (the build script does).");
  process.exit(1);
}
const scriptSize = gzipSync(script, { level: 9 }).length;
if (scriptSize > SCRIPT_LIMIT) {
  console.error(`dist/bruhs.js is ${scriptSize} bytes compressed. The limit is ${SCRIPT_LIMIT}: make it smaller, or raise the limit and say so in the changelog.`);
  process.exit(1);
}

const expected = [
  ...["blink", "fast", "standard", "slow", "bloom"].map((d) => `duration-${d}`),
  ...["standard", "entrance", "exit", "bloom"].map((e) => `ease-${e}`),
  ...["fade", "rise", "drop", "pop"].flatMap((name) => [`animate-${name}-in`, `animate-${name}-out`]),
  ...["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit", "accent", "normal", "warning", "critical", "none"].map((tone) => `tone-${tone}`),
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
  ...["badge", "badge-outline", "link", "link-quiet"],
  ...["field", "field-help", "field-error", "input-sm", "select", "select-sm", "checkbox", "radio", "toggle", "choice"],
  ...["tabs", "tab", "breadcrumb", "disclosure", "disclosure-group"],
  ...["table", "table-hover", "table-compact"],
  ...["alert", "alert-title", "progress", "meter", "skeleton"],
  ...["sheet"],
  ...["toaster", "toast", "palette", "palette-field", "palette-list", "palette-heading", "palette-status", "palette-keys"],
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
  // A leaving a script sets off: the class waits on the element until `data-leaving` is set.
  ...Object.fromEntries(["fade", "rise", "drop", "pop"].map((name) => [`data-leaving:animate-${name}-out`, `.data-leaving\\:animate-${name}-out[data-leaving]{`])),
};
const dropped = Object.entries(promised).filter(([, needle]) => !css.includes(needle)).map(([name]) => name);
if (dropped.length) {
  console.error(`dist/bruhs.css is missing ${dropped.join(", ")}`);
  process.exit(1);
}
// The bundle is built from the theme's stylesheet, whose font rules load from /fonts/, the root of whatever site serves
// the page. The bundle's own rules load from beside it. With both in, a character no Monaspace file has sent a browser
// back through every rule of the family, and it asked the site's root for two files that aren't there.
// scripts/finish-bundle.mjs takes the root-path rules out.
if (css.includes("url(/fonts/")) {
  console.error("dist/bruhs.css has a font rule that loads from /fonts/. The bundle's fonts sit beside it: run scripts/finish-bundle.mjs after Tailwind (the build script does).");
  process.exit(1);
}
// A file with a range comes after every file without one, or the file without would draw its characters.
if (css.lastIndexOf("url(./fonts/Monaspace") > css.indexOf("url(./fonts/extended/")) {
  console.error("dist/bruhs.css has a main font rule (url(./fonts/Monaspace…) after an extended one. The extended rules must come last.");
  process.exit(1);
}

// Icons: the core list in its three sizes, and no icon from outside it. An app with Tailwind gets any of the 1,512 by
// writing its class. A page on the bundle has no Tailwind, so it gets the ones the apps use.
const core = Object.keys(JSON.parse(readFileSync(new URL("../src/lib/icons/core.json", import.meta.url), "utf8")));
const iconClasses = new Set([...css.matchAll(/\.(icon-[a-z0-9]+(?:-[a-z0-9]+)*(?:\\\/\d+)?)(?=[{,:)\s>+~])/g)].map((match) => match[1].replace("\\", "")));
// And the icons no library has, which are Bruhs' own drawings under names of their own: the faces and the fruits.
const own = Object.keys(JSON.parse(readFileSync(new URL("../src/lib/icons/bruhs.json", import.meta.url), "utf8"))).filter((name) => !core.includes(name));
const wanted = [...core, ...own].flatMap((name) => [`icon-${name}`, `icon-${name}/20`, `icon-${name}/24`]);
const missingIcons = wanted.filter((name) => !iconClasses.has(name));
if (missingIcons.length) {
  console.error(`dist/bruhs.css is missing ${missingIcons.length} icon class(es): ${missingIcons.slice(0, 8).join(", ")}${missingIcons.length > 8 ? "…" : ""}. Check the icon safelist in bundle.css against src/lib/icons/core.json and bruhs.json.`);
  process.exit(1);
}
const carried = [...core, ...own];
const strays = [...iconClasses].filter((name) => !carried.includes(name.replace(/\/\d+$/, "").replace(/^icon-/, "").replace(/-fill$/, "")) && !carried.includes(name.replace(/\/\d+$/, "").replace(/^icon-/, "")));
if (strays.length) {
  console.error(`dist/bruhs.css holds ${strays.length} icon class(es) it should not: ${strays.slice(0, 8).join(", ")}. The bundle carries the core icons and Bruhs' own, and no other; find where the build's scan met them.`);
  process.exit(1);
}
// The build's scan reads the package's own files. A class only a test names has no business in the bundle.
if (css.includes(".md\\:font-ss02")) {
  console.error("dist/bruhs.css holds md:font-ss02, which only the package's tests name. Keep tests out of the bundle's scan: @source not in bundle.css.");
  process.exit(1);
}

console.log(`verify-bundle: all ${expected.length} documented classes compile, with ${Object.keys(promised).length} rules that aren't classes and ${wanted.length} icon classes: ${core.length} core icons and ${own.length} of Bruhs' own, at three sizes`);
console.log(`verify-bundle: dist/bruhs.js is ${script.length} bytes, ${scriptSize} compressed, of ${SCRIPT_LIMIT} allowed`);
