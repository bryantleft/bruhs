#!/usr/bin/env node
/**
 * bruhs-theme-lint — fails when app code steps outside the Bruhs vocabulary.
 *
 *   bruhs-theme-lint [paths…] [--light] [--skip rule,rule] [--ignore path-substring]…
 *
 * Paths default to `src`. Pass `--light` in an app that supports light: it adds the `neutral` rule, which sends raw
 * longan, rambutan and white to a role. Silence one line with a `bruhs-theme-ignore` comment on it or
 * on the line above, and say why next to it.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { loadTables } from "../src/lib/icons/load.mjs";
import { namesOf } from "../src/lib/icons/table.mjs";

/** Every icon's name, and every name with -fill, read once and only when a file names an icon. */
let iconNames;
function icons() {
  if (!iconNames) {
    const names = namesOf(loadTables());
    iconNames = { plain: new Set(names), all: [...names, ...names.map((name) => `${name}-fill`)] };
  }
  return iconNames;
}

/** How many single-letter edits turn one word into another, or `limit + 1` once it is clear there are more. */
function editsBetween(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...next) > limit) return limit + 1;
    row = next;
  }
  return row[b.length];
}

/** English words that follow "icon-" in a sentence or a comment: an icon-only button, the icon-set rule. None is an icon. */
const ICON_WORDS = new Set(["only", "set", "sets", "unknown", "button", "buttons", "size", "sizes", "sized", "font", "fonts", "name", "names", "class", "classes", "like", "based", "first", "free", "plugin", "style", "styles"]);

/** What is wrong with an `icon-…` class, or undefined when it names an icon at a size the set has. */
function iconFault([whole, name, size]) {
  if (ICON_WORDS.has(name)) return undefined;
  const { plain, all } = icons();
  const known = plain.has(name) || (name.endsWith("-fill") && plain.has(name.slice(0, -5)));
  if (!known) {
    // The nearest name within two edits, if there is one. A typo is the usual cause.
    const near = all.map((candidate) => [candidate, editsBetween(name, candidate, 2)]).filter(([, edits]) => edits <= 2).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))[0];
    return `"${whole}": no such icon. ${near ? `Did you mean icon-${near[0]}?` : "Find one at design.bruhs.dev/icons"}`;
  }
  if (size !== undefined && size !== "20" && size !== "24") return `"${whole}": an icon is 16px as icon-${name}, or icon-${name}/20 or icon-${name}/24`;
  return undefined;
}

const RULES = [
  {
    id: "shadow",
    pattern: /\bshadow-(?:2xs|xs|sm|md|lg|xl|2xl)\b/g,
    fix: "Bruhs has no drop shadows; use a surface-* class or a tone step plus inset-ring",
  },
  {
    id: "radius",
    pattern: /\brounded(?:-(?:t|r|b|l|tl|tr|br|bl|s|e|ss|se|es|ee))?(?:-(?:xs|sm|md|lg|xl|2xl|3xl|4xl|full)\b|(?![\w-]))/g,
    fix: "use a fruit radius: rounded-seed, grape, lychee, mango, pomelo or orb",
  },
  {
    id: "palette",
    pattern:
      /\b(?:bg|text|border|ring|inset-ring|outline|fill|stroke|divide|from|via|to|placeholder|decoration|accent|caret)-(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}|black)\b/g,
    fix: "Tailwind's default palette isn't in Bruhs; use a fruit colour (rambutan and longan for neutrals)",
  },
  {
    id: "type",
    pattern: /\btext-(?:xs|sm|base|lg|xl|[2-9]xl)\b|\btext-\[\d[\d.]*(?:px|rem|em)\]/g,
    fix: "use a role utility such as text-body-sm, text-label or text-h3 instead of a raw size",
  },
  {
    id: "weight",
    pattern: /\bfont-(?:bold|extrabold|black)\b/g,
    fix: "use font-semibold or font-medium",
  },
  {
    id: "motion",
    pattern: /\bduration-\d+\b|\bease-(?:in-out|linear|in|out)(?![\w-])|\btransition-all\b/g,
    fix: "use duration-blink/fast/standard/slow/bloom, ease-standard/entrance/exit, and name the transitioned properties",
  },
  {
    id: "z-index",
    pattern: /(?<![\w-])-?z-(?:[1-9]\d*)\b/g,
    fix: "use z-raised, z-sticky, z-overlay, z-modal, z-popover, z-toast or z-tooltip",
  },
  {
    id: "color",
    // Hex only where a colour value can start, so `href="#delete"` anchors stay quiet.
    pattern: /(?:(?<=[[(,:]\s*)|(?<=["'`]))#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab)\(/g,
    // In CSS any value position counts, e.g. `border: 1px solid #0a0a0a`.
    cssPattern: /(?<=[\s[(,:])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab)\(/g,
    fix: "use a colour token: a fruit utility or var(--color-…)",
    skipLine: /\b(?:href|to|id)=["'{]/,
  },
  {
    id: "neutral",
    // Only with --light. A raw neutral is one tone in every appearance, so it is wrong in one of them.
    light: true,
    // A utility, or the variable itself: `var(--color-longan-900)` and Tailwind's short form `bg-(--color-longan-900)`.
    pattern:
      /\b(?:bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|inset-ring|outline|fill|stroke|divide|from|via|to|placeholder|decoration|accent|caret)-(?:(?:longan|rambutan)-\d{2,3}|white)(?:\/\d+)?(?![\w-])|\(--color-(?:longan|rambutan)-\d{2,3}\)/g,
    // In CSS the same, since `@apply` takes utilities, and the keyword `white` as a value.
    cssPattern:
      /\b(?:bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|inset-ring|outline|fill|stroke|divide|from|via|to|placeholder|decoration|accent|caret)-(?:(?:longan|rambutan)-\d{2,3}|white)(?:\/\d+)?(?![\w-])|\(--color-(?:longan|rambutan)-\d{2,3}\)|(?<![\w-])white(?![\w-])/g,
    fix: "this app supports light; use a role such as bg-canvas, text-fg-secondary or border-hairline",
  },
  {
    id: "icon-unknown",
    // A class that names no icon, or a size the set has no cut for. Tailwind writes nothing for either and says nothing,
    // so the icon is simply not there. Not a file name (icon-512.png), a variable (--icon-size), part of a longer
    // word (btn-icon, data-icon-name), a class a stylesheet defines (.icon-grid) or a value in brackets.
    pattern: /(?<![\w/.-])icon-([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/(\d+))?(?![\w.[(/-])/g,
    check: iconFault,
  },
  {
    id: "icon-set",
    // Another icon set: its package by name, or its Iconify classes. Iconify itself stays, for pictures Phosphor has
    // none of, such as file type logos.
    pattern: /["'](?:lucide-react|@heroicons\/[\w/-]+|@iconify-json\/(?:lucide|heroicons[\w-]*))["']|(?<![\w-])(?:lucide|heroicons(?:-outline|-solid)?)--[a-z0-9-]+|(?<![\w-])i-(?:lucide|heroicons)[-:][a-z0-9-]+/g,
    // A package is matched with its quotes, so that a word in a sentence is not. The message names it without them.
    check: ([whole]) => `"${whole.replace(/^["']|["']$/g, "")}": Bruhs draws its icons from Phosphor: write a class such as icon-copy, and see design.bruhs.dev/icons`,
  },
];

const EXTENSIONS = new Set([".astro", ".tsx", ".ts", ".jsx", ".js", ".mjs", ".css", ".html", ".svelte", ".vue", ".mdx"]);
const SKIP_DIRS = new Set(["node_modules", "dist", "build", ".astro", ".output", ".vercel", ".turbo", ".react-router"]);
const IGNORE_MARK = "bruhs-theme-ignore";

function parseArgs(argv) {
  const paths = [];
  const skip = new Set();
  const ignore = [];
  let light = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--light") light = true;
    else if (arg === "--skip") for (const id of (argv[++i] ?? "").split(",")) skip.add(id.trim());
    else if (arg === "--ignore") ignore.push(argv[++i] ?? "");
    else paths.push(arg);
  }
  const known = new Set(RULES.map((r) => r.id));
  for (const id of skip) {
    if (!known.has(id)) {
      console.error(`bruhs-theme-lint: unknown rule "${id}" in --skip (rules: ${[...known].join(", ")})`);
      process.exit(2);
    }
  }
  return { paths: paths.length ? paths : ["src"], skip, ignore, light };
}

function* walk(path) {
  const stat = statSync(path, { throwIfNoEntry: false });
  if (!stat) {
    console.error(`bruhs-theme-lint: "${path}" does not exist`);
    process.exit(2);
  }
  if (stat.isFile()) {
    if (EXTENSIONS.has(extname(path))) yield path;
    return;
  }
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
    if (entry.name.endsWith(".gen.ts")) continue;
    yield* walk(join(path, entry.name));
  }
}

const { paths, skip, ignore, light } = parseArgs(process.argv.slice(2));
const rules = RULES.filter((r) => !skip.has(r.id) && (light || !r.light));
const findings = [];

for (const root of paths) {
  for (const file of walk(root)) {
    const shown = relative(process.cwd(), file);
    if (ignore.some((part) => part && shown.includes(part))) continue;
    const isCss = extname(file) === ".css";
    const source = readFileSync(file, "utf8");
    const lines = source.split("\n");
    // In CSS a comment is words, not values: "a white card" is no color. The comments are blanked for matching, line
    // for line, and kept for the ignore mark, which lives in one.
    const read = isCss ? source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " ")).split("\n") : lines;
    read.forEach((line, index) => {
      if (lines[index].includes(IGNORE_MARK) || lines[index - 1]?.includes(IGNORE_MARK)) return;
      for (const rule of rules) {
        if (rule.skipLine?.test(line)) continue;
        const pattern = (isCss && rule.cssPattern) || rule.pattern;
        for (const match of line.matchAll(pattern)) {
          // A rule that needs more than a pattern says what is wrong itself, or that nothing is.
          const said = rule.check ? rule.check(match) : `"${match[0]}": ${rule.fix}`;
          if (said !== undefined) findings.push(`${shown}:${index + 1}:${match.index + 1}  ${rule.id}  ${said}`);
        }
      }
    });
  }
}

if (findings.length) {
  console.error(findings.join("\n"));
  console.error(
    `\nbruhs-theme-lint: ${findings.length} value(s) outside the Bruhs vocabulary. ` +
      `Fix them, or mark a deliberate exception with a "${IGNORE_MARK}" comment saying why.`,
  );
  process.exit(1);
}
console.log(`bruhs-theme-lint: clean (${rules.map((r) => r.id).join(", ")})`);
