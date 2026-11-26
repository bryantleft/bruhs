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
import { fillNamesOf, namesOf } from "../src/lib/icons/table.mjs";

/** Every icon's name, and with -fill every name that has a fill cut, read once and only when a file names an icon. */
let iconNames;
function icons() {
  if (!iconNames) {
    const tables = loadTables();
    const [names, filled] = [namesOf(tables), fillNamesOf(tables)];
    iconNames = { plain: new Set(names), filled: new Set(filled), all: [...names, ...filled.map((name) => `${name}-fill`)] };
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

/** The same text with its comments blanked, line for line: a rule then reads what a file says, not what it mentions. */
function withoutComments(source, extension) {
  const blank = (comment) => comment.replace(/[^\n]/g, " ");
  let text = source.replace(/\/\*[\s\S]*?\*\//g, blank);
  if (extension !== ".css") {
    // A line comment starts a line or follows a space or the end of a statement. The // of a URL follows a colon.
    text = text.replace(/(^|[\s;{}(),])\/\/[^\n]*/gm, (whole, before) => before + " ".repeat(whole.length - before.length));
    text = text.replace(/<!--[\s\S]*?-->/g, blank);
  }
  return text;
}

/** Where what opens just before `from` ends: a quote's partner, or the bracket that closes this one, strings inside skipped. */
function closeOf(text, from, opener) {
  if (opener === '"' || opener === "'" || opener === "`") {
    for (let at = from; at < text.length; at++) {
      if (text[at] === "\\") at++;
      else if (text[at] === opener) return at;
    }
    return text.length;
  }
  const closer = opener === "{" ? "}" : ")";
  let depth = 1;
  for (let at = from; at < text.length; at++) {
    const char = text[at];
    if (char === '"' || char === "'" || char === "`") at = closeOf(text, at + 1, char);
    else if (char === opener) depth++;
    else if (char === closer && --depth === 0) return at;
  }
  return text.length;
}

/** Where classes are written: a class attribute's value, a call that joins class names, and @apply. */
const CLASS_OPENERS = /(?<![\w-])(?:class|className|class:list|:class|v-bind:class|ngClass|\[ngClass\]|\[class\])\s*=\s*(["'`{])|(?<![\w.$])(?:cn|clsx|cx|cva|tv|twMerge|twJoin|classNames|classnames)\s*(\()|@apply\b|@source\s+inline(\()/g;
/** Where a name is something else: an id or a reference to one, a data or ARIA attribute, a name CSS takes for itself. */
const OTHER_OPENERS = /(?<![\w-])(?:id|for|htmlFor|href|name|key|aria-[\w-]+|data-[\w-]+)\s*=\s*(["'`{])|@keyframes\s|(?<![\w-])(?:animation(?:-name)?|view-transition-name|anchor-name|container(?:-name)?|grid-area)\s*:/g;

/** Each stretch of a text that an opener starts, as where it begins and ends. */
function stretches(text, openers) {
  return [...text.matchAll(openers)].map((match) => {
    const from = match.index + match[0].length;
    const opener = match[1] ?? match[2] ?? match[3];
    // With no bracket or quote to close, it runs to the end of the declaration or the start of a block.
    const end = opener ? closeOf(text, from, opener) : text.slice(from).search(/[;{]/);
    return [from, opener ? end : end < 0 ? text.length : from + end];
  });
}

/** Every class starting icon- that a linted stylesheet defines: a class of the app's own, which is no icon and no slip. */
const ownIconClasses = new Set();

/**
 * What is wrong with an `icon-…` name, or undefined when nothing is. A real icon's name is checked wherever it is
 * written, and so is a slip in one. Any other name is judged only where classes are written, which is the one place it
 * would be asked to draw.
 */
function iconFault([whole, name, size, late], where) {
  const { plain, filled, all } = icons();
  const isIcon = (candidate) => plain.has(candidate) || (candidate.endsWith("-fill") && filled.has(candidate.slice(0, -5)));
  if (isIcon(name)) {
    if (late) return `"${whole}": the cut comes before the size: icon-${name}-fill/${size}`;
    if (size !== undefined && size !== "20" && size !== "24") return `"${whole}": an icon is 16px as icon-${name}, or icon-${name}/20 or icon-${name}/24`;
    return undefined;
  }
  // An icon that is Bruhs' alone, asked for in a cut it was never drawn in. Tailwind would write nothing for it.
  if (name.endsWith("-fill") && plain.has(name.slice(0, -5)) && !where.notClass) return `"${whole}": ${name.slice(0, -5)} has no fill cut. It is drawn as icon-${name.slice(0, -5)}${size === undefined ? "" : `/${size}`}`;
  const lower = name.toLowerCase();
  if (lower !== name) return isIcon(lower) ? `"${whole}": an icon's name is lowercase: icon-${lower}` : undefined;
  // The nearest name within two edits, if there is one.
  const near = all.map((candidate) => [candidate, editsBetween(name, candidate, 2)]).filter(([, edits]) => edits <= 2).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))[0];
  // A letter or two from a real icon's name, in a name too long to be a word of its own: a slip, wherever it is.
  if (near && near[1] <= (name.length >= 12 ? 2 : name.length >= 6 ? 1 : 0) && !where.notClass) return `"${whole}": no such icon. Did you mean icon-${near[0]}?`;
  if (!where.inClass || ownIconClasses.has(name)) return undefined;
  // A hint only when it is near enough to be meant: "heart" is no help to someone who wrote "heavy".
  const hint = near && near[1] <= (name.length >= 9 ? 2 : 1);
  return `"${whole}": no such icon. ${hint ? `Did you mean icon-${near[0]}?` : "icon- is the theme's prefix for icons: find one at design.bruhs.dev/icons, or give a class of your own another name"}`;
}

/** The seven fruits a fill can be written in. */
const FRUITS = "lychee|persimmon|durian|pandan|blueberry|mangosteen|dragonfruit";
/** The fruits the old badge recipes were written in. Rambutan's is the neutral badge. */
const BADGE_FRUITS = `${FRUITS}|rambutan`;

/** What to write in place of an animation that is not the theme's. */
const NAMED_ANIMATION = "use a named animation: animate-fade-in, animate-rise-in, animate-drop-in or animate-pop-in, each with an -out";
const ANIMATION_FIX = {
  spin: "use the spinner class, which slows for reduced motion",
  pulse: `use the skeleton class for something that is loading, or ${NAMED_ANIMATION.slice(4)}`,
  other: NAMED_ANIMATION,
};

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
    id: "animation",
    // Tailwind's stock animations run on values of their own, and a bracketed one on whatever is written in it. Neither
    // stands still for reduced motion. A stylesheet's own keyframes are an app's own business and are not read.
    // A bracketed one is brackets that close and end the class: `animate-[a-z]+` in a regular expression is neither.
    pattern: /(?<![\w-])animate-(?:(spin|ping|pulse|bounce)(?![\w-])|\[(?=[^\]\s]*\](?![\w+*?{-])))/g,
    // A comment that names one is words about the code.
    skipComments: true,
    check: ([whole, stock]) => `"${whole}": ${ANIMATION_FIX[stock] ?? ANIMATION_FIX.other}`,
  },
  {
    id: "recipe",
    // A long recipe the theme has a class for. Only the recipe whole, on one line: a soft fill with its own fruit's
    // ring, set in the small label type, is the old soft badge, and a ring at 30% with its fruit's text and no fill,
    // in that type, the old outline one. A fill with its ring and no such type is a tinted panel, which the guide's
    // opacity pattern still offers for a shape of an app's own.
    //
    // The form controls the same way. A control stripped of the system's look that takes a fill when it is checked
    // is a checkbox or a radio drawn by hand. A pill of a fixed width that takes a fruit's fill when the box inside
    // it is checked is the old toggle's track: a chip that does the same has no width of its own. And a select
    // stripped of its look is one with a caret drawn beside it. A range input or a control of an app's own, stripped
    // and nothing more, is none of these. A comment that names any of them is words about the code.
    skipComments: true,
    pattern: new RegExp(
      [
        `(?<![\\w-])bg-(?<soft>${BADGE_FRUITS})-500/15(?![\\w-])`,
        `(?<![\\w-])inset-ring-(?<outline>${BADGE_FRUITS})-400/30(?![\\w-])`,
        // The fill a control takes when it is checked, and not the one it takes when it is also disabled.
        `(?<![\\w:-])(?<box>checked:bg-[\\w/.()-]+)`,
        `(?<![\\w:-])(?<track>has-checked:bg-(?:(?:${FRUITS})-\\d{2,3}|accent-fill))(?![\\w/-])`,
        `(?<![\\w:-])(?<bare>appearance-none)(?![\\w-])`,
      ].join("|"),
      "g",
    ),
    check: (match) => {
      const { soft, outline, box, track, bare } = match.groups;
      const has = (utility) => new RegExp(`(?<![\\w-])${utility}(?![\\w-])`).test(match.input);
      const tone = (fruit) => (fruit === "rambutan" ? "" : ` tone-${fruit}`);
      if (soft) return has(`inset-ring-${soft}-400/20`) && has("text-label-sm") ? `"${match[0]}": with its ring and its small label type this is the old soft badge, which is a class now: badge${tone(soft)}` : undefined;
      if (outline) return has(`text-${outline}-300`) && has("text-label-sm") && !new RegExp(`(?<![\\w-])bg-${outline}-`).test(match.input) ? `"${match[0]}": with its text this is the old outline badge, which is a class now: badge badge-outline${tone(outline)}` : undefined;
      if (box) return has("appearance-none") ? `"${box}": with appearance-none this is a checkbox or a radio drawn by hand, which is a class now: checkbox, or radio` : undefined;
      if (track) return has("rounded-orb") && has("w-(?:9|10|11|12)") ? `"${track}": with rounded-orb and a width of its own this is the old toggle, which is a class now: toggle, on the checkbox itself with role="switch"` : undefined;
      return /<select\b/.test(match.input) ? `"${bare}": a select drawn by hand is a class now: put select on an element around it, and leave the control bare` : undefined;
    },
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
    // word (btn-icon, data-icon-name), an id (#icon-copy), a selector (.icon-grid) or a value in brackets. A comment
    // is words about the code, so it is not read.
    pattern: /(?<![\w/.#-])icon-([A-Za-z0-9]+(?:-[A-Za-z0-9]+)*)(?:\/(\d+)(-fill)?)?(?![\w.[(/-])/g,
    skipComments: true,
    check: iconFault,
  },
  {
    id: "icon-set",
    // Another icon set: its package by name, or its Iconify classes. Iconify itself stays, for pictures Phosphor has
    // none of, such as file type logos.
    // A package of either set for any framework, with or without a path inside it; the bare package where it is
    // imported; an Iconify name such as "lucide:copy"; and the classes Iconify and UnoCSS write for either.
    pattern: /["'](?:lucide-[a-z-]+(?:\/[\w./-]+)?|@lucide\/[\w./-]+|@heroicons\/[\w./-]+|@iconify(?:-json|-icons)\/(?:lucide|heroicons[\w-]*)(?:\/[\w-]+)?|(?:lucide|heroicons(?:-outline|-solid)?):[a-z0-9-]+)["']|(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*)["'](?:lucide|heroicons)["']|(?<![\w-])(?:lucide|heroicons(?:-outline|-solid)?)--[a-z0-9-]+|(?<![\w-])i-(?:lucide|heroicons)[-:][a-z0-9-]+/g,
    // A package is matched with its quotes, so that a word in a sentence is not. The message names it without them.
    check: ([whole]) => `"${whole.match(/["']([^"']+)["']/)?.[1] ?? whole}": Bruhs draws its icons from Phosphor: write a class such as icon-copy, and see design.bruhs.dev/icons`,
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

const files = [];
for (const root of paths) {
  for (const file of walk(root)) {
    const shown = relative(process.cwd(), file);
    if (ignore.some((part) => part && shown.includes(part))) continue;
    files.push({ shown, extension: extname(file), source: readFileSync(file, "utf8") });
  }
}

// A class a stylesheet here defines is the app's own, whatever it starts with. They are gathered before any file is read.
for (const { extension, source } of files) {
  const sheets = extension === ".css" ? [source] : [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1]);
  for (const sheet of sheets) for (const [, name] of withoutComments(sheet, ".css").matchAll(/\.icon-([A-Za-z0-9]+(?:-[A-Za-z0-9]+)*)(?![\w-])/g)) ownIconClasses.add(name);
}

for (const { shown, extension, source } of files) {
  const isCss = extension === ".css";
  const lines = source.split("\n");
  // In CSS a comment is words, not values: "a white card" is no color. The comments are blanked for matching, line
  // for line, and kept for the ignore mark, which lives in one. A rule may ask for the same in any file.
  const blanked = withoutComments(source, extension);
  const quiet = blanked.split("\n");
  const read = isCss ? quiet : lines;
  // Where each line starts in the file, for a rule that asks what a match sits inside.
  const starts = [];
  for (let at = 0, index = 0; index < quiet.length; at += quiet[index].length + 1, index++) starts.push(at);
  let classes;
  let others;
  const inside = (found, offset) => found.some(([from, to]) => offset >= from && offset <= to);
  const whereIs = (offset) => ({
    get inClass() {
      classes ??= stretches(blanked, CLASS_OPENERS);
      return inside(classes, offset);
    },
    get notClass() {
      others ??= stretches(blanked, OTHER_OPENERS);
      return inside(others, offset);
    },
  });
  read.forEach((line, index) => {
    if (lines[index].includes(IGNORE_MARK) || lines[index - 1]?.includes(IGNORE_MARK)) return;
    for (const rule of rules) {
      const text = rule.skipComments ? quiet[index] : line;
      if (rule.skipLine?.test(text)) continue;
      const pattern = (isCss && rule.cssPattern) || rule.pattern;
      for (const match of text.matchAll(pattern)) {
        // A rule that needs more than a pattern says what is wrong itself, or that nothing is.
        const said = rule.check ? rule.check(match, whereIs(starts[index] + match.index)) : `"${match[0]}": ${rule.fix}`;
        if (said !== undefined) findings.push(`${shown}:${index + 1}:${match.index + 1}  ${rule.id}  ${said}`);
      }
    }
  });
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
