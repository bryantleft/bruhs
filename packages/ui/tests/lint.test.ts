import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const linter = fileURLToPath(new URL("../scripts/lint.mjs", import.meta.url));

/** Lints a folder holding the given files, then removes it. */
function lint(files: Record<string, string>, flags: readonly string[] = []): { status: number | null; stderr: string; stdout: string } {
  const folder = mkdtempSync(path.join(tmpdir(), "bruhs-theme-lint-"));
  try {
    for (const [name, text] of Object.entries(files)) writeFileSync(path.join(folder, name), text);
    const { status, stderr, stdout } = spawnSync(process.execPath, [linter, ".", ...flags], { cwd: folder, encoding: "utf8" });
    return { status, stderr, stdout };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const RAW = { "page.html": `<p class="text-rambutan-400 bg-longan-900 inset-ring-white/10">Checked a minute ago</p>\n` };
const findings = (stderr: string) => stderr.split("\n").filter((line) => /\s{2}neutral\s{2}/.test(line));

test("without --light, raw neutrals pass", () => {
  const out = lint(RAW);
  assert.equal(out.status, 0, out.stderr);
  assert.doesNotMatch(out.stdout, /neutral/, "a rule that did not run is not listed as clean");
});

test("with --light, raw neutral utilities fail and the fix names a role", () => {
  const out = lint(RAW, ["--light"]);
  assert.equal(out.status, 1);
  assert.equal(findings(out.stderr).length, 3, out.stderr);
  for (const line of findings(out.stderr)) assert.match(line, /bg-canvas|text-fg-secondary|border-hairline/);
});

test("with --light, raw neutral variables and the white keyword fail in CSS", () => {
  const out = lint({ "a.css": `.x { color: var(--color-rambutan-100); border-color: color-mix(in oklab, white 10%, transparent); }\n` }, ["--light"]);
  assert.equal(out.status, 1);
  assert.equal(findings(out.stderr).length, 2, out.stderr);
});

test("with --light, a raw neutral in @apply fails in CSS", () => {
  const out = lint({ "a.css": `.x {\n  @apply bg-longan-900 text-rambutan-100 border-white/10;\n}\n` }, ["--light"]);
  assert.equal(out.status, 1);
  assert.equal(findings(out.stderr).length, 3, out.stderr);
});

test("with --light, a raw neutral named by its variable in a class fails", () => {
  const out = lint({ "page.html": `<p class="bg-(--color-longan-900) text-(--color-rambutan-100)">Live</p>\n` }, ["--light"]);
  assert.equal(out.status, 1);
  assert.equal(findings(out.stderr).length, 2, out.stderr);
});

test("with --light, a comment in CSS is not read as a value", () => {
  const out = lint({ "a.css": `/* A white card on paper, and var(--color-longan-900) behind it. */\n.x {\n  color: var(--role-text); /* not white */\n}\n` }, ["--light"]);
  assert.equal(out.status, 0, out.stderr);
});

test("a comment in CSS still silences the line under it", () => {
  const out = lint({ "a.css": `/* bruhs-theme-ignore: the palette is the subject here */\n.x { color: var(--color-longan-900); }\n` }, ["--light"]);
  assert.equal(out.status, 0, out.stderr);
});

test("with --light, fruit accents and roles pass", () => {
  const out = lint({ "page.html": `<p class="bg-persimmon-500 text-fg-secondary border-hairline bg-pandan-500/15 text-on-accent-fill">Live</p>\n` }, ["--light"]);
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /neutral/, "the rule is listed among the clean ones");
});

test("with --light, a word that only contains white passes", () => {
  const out = lint({ "a.css": `.x { white-space: nowrap; }\n`, "page.html": `<p class="whitespace-nowrap">Live</p>\n` }, ["--light"]);
  assert.equal(out.status, 0, out.stderr);
});

test("with --light, an ignore comment still silences a line", () => {
  const out = lint({ "page.html": `<!-- bruhs-theme-ignore: the palette is the subject here -->\n<span class="bg-longan-900"></span>\n` }, ["--light"]);
  assert.equal(out.status, 0, out.stderr);
});

test("--skip neutral is accepted with or without --light", () => {
  assert.equal(lint(RAW, ["--light", "--skip", "neutral"]).status, 0);
  assert.equal(lint(RAW, ["--skip", "neutral"]).status, 0);
});

const of = (rule: string, stderr: string) => stderr.split("\n").filter((line) => new RegExp(`\\s{2}${rule}\\s{2}`).test(line));

test("icon-unknown: a class that names no icon fails, with the nearest name", () => {
  const out = lint({ "page.html": `<span class="icon-magnifying-glas"></span>\n<span class="icon-star-filled hover:icon-zzqqxx"></span>\n` });
  assert.equal(out.status, 1);
  const lines = of("icon-unknown", out.stderr);
  assert.equal(lines.length, 3, out.stderr);
  // Tailwind writes nothing for a name it doesn't know, and says nothing either.
  assert.match(lines[0], /page\.html:1:\d+ {2}icon-unknown {2}"icon-magnifying-glas": no such icon\. Did you mean icon-magnifying-glass\?/);
  assert.match(lines[1], /"icon-star-filled": no such icon\. Did you mean icon-star-fill\?/);
  // Nothing is near this one, so it is pointed at the list.
  assert.match(lines[2], /"icon-zzqqxx": no such icon\. icon- is the theme's prefix for icons: find one at design\.bruhs\.dev\/icons/);
});

test("icon-unknown: the fill cut of an icon that has none fails, and says how it is drawn", () => {
  // The faces and the fruits are Bruhs' alone, with no fill cut of Phosphor's behind them. Tailwind writes nothing for it.
  const out = lint({ "page.html": `<span class="icon-bruh-fill"></span>\n<span class="icon-lychee-fill/24 icon-bruh icon-durian/20 icon-lock-fill"></span>\n` });
  assert.equal(out.status, 1);
  const lines = of("icon-unknown", out.stderr);
  assert.equal(lines.length, 2, out.stderr);
  assert.match(lines[0], /page\.html:1:\d+ {2}icon-unknown {2}"icon-bruh-fill": bruh has no fill cut\. It is drawn as icon-bruh/);
  assert.match(lines[1], /"icon-lychee-fill\/24": lychee has no fill cut\. It is drawn as icon-lychee\/24/);
});

test("icon-unknown: a size the set has no cut for fails, and says which sizes there are", () => {
  const out = lint({ "app.tsx": `export const A = () => <span className="icon-copy/18" />;\nexport const B = () => <span className="icon-copy/16" />;\n` });
  assert.equal(out.status, 1);
  const lines = of("icon-unknown", out.stderr);
  assert.equal(lines.length, 2, out.stderr);
  assert.match(lines[0], /"icon-copy\/18": an icon is 16px as icon-copy, or icon-copy\/20 or icon-copy\/24/);
  assert.match(lines[1], /"icon-copy\/16": an icon is 16px as icon-copy/);
});

test("icon-unknown: real icons pass, in every size and cut, under a variant, and in a list of classes", () => {
  const out = lint({
    "page.html": `<span class="icon-copy icon-copy/20 icon-star-fill/24 hover:icon-x md:icon-magnifying-glass/24"></span>\n`,
    "app.tsx": `export const names = cn("icon-lock", open && "icon-lock-open", \`icon-trash\`);\n`,
  });
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /icon-unknown/, "the rule is listed among the clean ones");
});

test("icon-unknown: what only looks like an icon class passes", () => {
  const out = lint({
    "page.html": [
      `<button class="btn btn-icon" data-icon-name="x"><img src="/icon-512.png" alt=""></button>`,
      `<span class="icon-[url(x.svg)]" style="--icon-size: 1rem"></span>`,
      `<p>An icon-only button needs a name. An icon-sized gap, the icon-set rule, an icon-like mark.</p>`,
      "",
    ].join("\n"),
    "a.css": `.icon-browser { width: var(--icon-size); }\n.x { background: url(/img/icon-512.png); }\n`,
  });
  assert.equal(out.status, 0, out.stderr);
});

test("icon-unknown: a word after icon- that is no class passes, wherever a class can't be", () => {
  // Each of these failed a check before, some with a hint that named an icon nobody meant.
  const out = lint({
    "notes.ts": [
      `// An icon-specific tweak for icon-heavy pages, and the icon-driven ones.`,
      `/* An icon-heavy`,
      ` * block of icon-driven words. */`,
      `export const label = t("icon-label");`,
      `export const field = document.getElementById("icon-heading");`,
      "",
    ].join("\n"),
    "page.tsx": [
      `export const Page = () => (`,
      `  <section id="icon-heading" aria-labelledby="icon-title" data-testid="icon-save">`,
      `    {/* icon-heavy, and icon-driven */}`,
      `    <label htmlFor="icon-field">Name</label>`,
      `    <p>An icon-heavy page reads slower than an icon-light one.</p>`,
      `    <a href="#icon-wrapper">Jump</a>`,
      `  </section>`,
      `);`,
      "",
    ].join("\n"),
    "page.html": `<!-- an icon-heavy page -->\n<p id="icon-gap">An icon-gap is the room beside one.</p>\n`,
    "motion.css": `@keyframes icon-spin { to { rotate: 1turn; } }\n.mark { animation: icon-spin 1s linear infinite; view-transition-name: icon-hero; }\n#icon-heading { margin: 0; }\n`,
  });
  assert.equal(out.status, 0, out.stderr);
});

test("icon-unknown: a class of the app's own that starts with icon- passes when a stylesheet defines it", () => {
  const files = { "page.html": `<div class="icon-wrapper"><span class="icon-copy"></span></div>\n` };
  assert.equal(lint({ ...files, "app.css": `.icon-wrapper { display: grid; }\n` }).status, 0);
  // With no stylesheet that defines it, it is a class that draws nothing. The hint names the prefix, not a far-off icon.
  const out = lint(files);
  assert.equal(out.status, 1);
  const [line, ...more] = of("icon-unknown", out.stderr);
  assert.deepEqual(more, []);
  assert.match(line, /"icon-wrapper": no such icon\. icon- is the theme's prefix for icons: find one at design\.bruhs\.dev\/icons, or give a class of your own another name/);
  assert.doesNotMatch(line, /Did you mean/);
});

test("icon-unknown: an unknown name fails wherever classes are written, and gets a hint only when one is near", () => {
  const out = lint({
    "app.tsx": [
      `export const A = () => <span className="icon-heavy" />;`,
      `export const B = () => <span className={cn("icon-save", open && "icon-serch")} />;`,
      `export const C = () => <span class:list={["icon-nope"]} />;`,
      "",
    ].join("\n"),
    "app.css": `.mark { @apply icon-gap; }\n`,
  });
  assert.equal(out.status, 1);
  const lines = of("icon-unknown", out.stderr);
  assert.equal(lines.length, 5, out.stderr);
  // Two edits from "heart" is not near enough to offer for a five-letter word, and "axe" is no hint for "save".
  for (const name of ["heavy", "save", "serch", "gap"]) assert.ok(lines.some((line) => line.includes(`"icon-${name}": no such icon. icon- is the theme's prefix`)), `icon-${name}: ${out.stderr}`);
  assert.ok(lines.some((line) => line.includes(`"icon-nope": no such icon. Did you mean icon-note?`)), out.stderr);
});

test("icon-unknown: a slip in a real icon's name fails anywhere, since nothing else it could be", () => {
  // A class kept in a variable or a table is in no class attribute. A name one letter from an icon's is still a slip.
  const out = lint({
    "marks.ts": [
      `export const mark = "icon-magnifying-glas";`,
      `export const rows = [{ written: "icon-arrow-elbow-left-upp" }, { written: "icon-Copy" }, { written: "icon-lock/20-fill" }, { written: "icon-copy/18" }];`,
      "",
    ].join("\n"),
  });
  assert.equal(out.status, 1);
  const lines = of("icon-unknown", out.stderr);
  assert.equal(lines.length, 5, out.stderr);
  assert.ok(lines.some((line) => line.includes(`"icon-magnifying-glas": no such icon. Did you mean icon-magnifying-glass?`)));
  assert.ok(lines.some((line) => line.includes(`"icon-arrow-elbow-left-upp": no such icon. Did you mean icon-arrow-elbow-left-up?`)));
  assert.ok(lines.some((line) => line.includes(`"icon-Copy": an icon's name is lowercase: icon-copy`)), out.stderr);
  assert.ok(lines.some((line) => line.includes(`"icon-lock/20-fill": the cut comes before the size: icon-lock-fill/20`)), out.stderr);
  assert.ok(lines.some((line) => line.includes(`"icon-copy/18": an icon is 16px as icon-copy`)));
});

test("icon-set: every way to bring Lucide or Heroicons in fails", () => {
  const out = lint({
    "a.tsx": [
      `import dynamicIconImports from "lucide-react/dynamic";`,
      `import { Camera } from "lucide-vue-next";`,
      `import Copy from "@lucide/astro/icons/copy";`,
      `import { createIcons } from "lucide";`,
      `const solid = await import("lucide-solid");`,
      `import { TrashIcon } from "@heroicons/vue/24/outline";`,
      `export const A = () => <Icon icon="lucide:copy" />;`,
      `export const B = () => <iconify-icon icon="heroicons:trash"></iconify-icon>;`,
      "",
    ].join("\n"),
  });
  assert.equal(out.status, 1);
  const lines = of("icon-set", out.stderr);
  assert.equal(lines.length, 8, out.stderr);
});

test("icon-set: a word that only holds lucide passes", () => {
  const out = lint({ "a.ts": `export const note = "a lucide explanation";\nexport const word = "elucidate";\nexport const set = "lucide";\n` });
  assert.equal(out.status, 0, out.stderr);
});

test("icon-unknown: an ignore comment silences a line, as for any rule", () => {
  const out = lint({ "page.html": `<!-- bruhs-theme-ignore: a class another stylesheet defines -->\n<span class="icon-sparkly-thing"></span>\n` });
  assert.equal(out.status, 0, out.stderr);
});

test("icon-set: another icon set fails, by import and by class", () => {
  const out = lint({
    "a.tsx": `import { Search } from "lucide-react";\nimport { TrashIcon } from "@heroicons/react/16/solid";\n`,
    "b.html": `<span class="iconify lucide--copy"></span>\n<span class="heroicons--trash i-lucide-copy"></span>\n`,
    "package.json.ts": `export const deps = ["@iconify-json/lucide"];\n`,
  });
  assert.equal(out.status, 1);
  const lines = of("icon-set", out.stderr);
  assert.equal(lines.length, 6, out.stderr);
  for (const line of lines) assert.match(line, /Bruhs draws its icons from Phosphor: write a class such as icon-copy/);
  // A package is named as it is written, without its quotes doubled.
  assert.ok(lines.some((line) => line.includes('  icon-set  "lucide-react": ')), out.stderr);
  assert.ok(lines.some((line) => line.includes('  icon-set  "lucide--copy": ')), out.stderr);
});

test("icon-set: Iconify stays for the pictures Phosphor has none of", () => {
  const out = lint({ "data.ts": `export const js = "iconify vscode-icons--file-type-js";\n`, "root.css": `@plugin "@iconify/tailwind4";\n` });
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /icon-set/);
});

test("the icon rules can be skipped by name", () => {
  const files = { "page.html": `<span class="icon-nope lucide--copy"></span>\n` };
  assert.equal(lint(files).status, 1);
  assert.equal(lint(files, ["--skip", "icon-unknown,icon-set"]).status, 0);
});

const animationFindings = (stderr: string) => stderr.split("\n").filter((line) => /\s{2}animation\s{2}/.test(line));

test("animation: Tailwind's stock animations and a bracketed one fail, and each fix names what to use", () => {
  const out = lint({ "page.html": `<p class="animate-pulse">a</p>\n<p class="animate-[wiggle_1s]">b</p>\n<p class="animate-spin">c</p>\n<p class="animate-bounce animate-ping">d</p>\n` });
  assert.equal(out.status, 1);
  const found = animationFindings(out.stderr);
  assert.equal(found.length, 5, out.stderr);
  assert.match(found[0], /"animate-pulse".*\bskeleton\b/);
  assert.match(found[1], /"animate-\[".*animate-fade-in/);
  assert.match(found[2], /"animate-spin".*\bspinner\b/);
  assert.match(found[3], /animate-fade-in/);
});

test("animation: a named animation, a variant of one and a stylesheet's own keyframes pass", () => {
  const out = lint({
    "page.html": `<p class="animate-fade-in duration-bloom data-leaving:animate-rise-out motion-safe:animate-pop-in">a</p>\n`,
    "a.css": `@keyframes hop { to { opacity: 0; } }\n.hop { animation: hop 0.76s infinite; }\n`,
  });
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /animation/, "the rule ran");
});

test("animation: a pattern in a script that only looks like a bracketed animation passes", () => {
  // `animate-[a-z]+` is a character class in a regular expression, not a class with a value in brackets.
  const out = lint({ "a.ts": "export const names = (css: string) => [...css.matchAll(/@utility (animate-[a-z]+-(?:in|out)) \\{/g)];\n" });
  assert.equal(out.status, 0, out.stderr);
});

const recipeFindings = (stderr: string) => stderr.split("\n").filter((line) => /\s{2}recipe\s{2}/.test(line));

test("recipe: the old soft badge and the old outline badge are reported, and each fix names the class with its tone", () => {
  const out = lint({
    "page.html": [
      `<span class="inline-flex items-center rounded-grape bg-pandan-500/15 text-pandan-200 px-2 py-1 text-label-sm inset-ring inset-ring-pandan-400/20">Live</span>`,
      `<span class="inline-flex items-center rounded-grape px-2 py-1 text-label-sm text-persimmon-300 inset-ring inset-ring-persimmon-400/30">Draft</span>`,
      "",
    ].join("\n"),
  });
  assert.equal(out.status, 1);
  const found = recipeFindings(out.stderr);
  assert.equal(found.length, 2, out.stderr);
  assert.match(found[0], /page\.html:1:.*badge tone-pandan/);
  assert.match(found[1], /page\.html:2:.*badge badge-outline tone-persimmon/);
});

test("recipe: the class, a soft fill alone, and a fill with another fruit's ring pass", () => {
  const out = lint({
    "page.html": [
      `<span class="badge tone-pandan">Live</span>`,
      `<div class="bg-pandan-500/15 p-4">A tinted panel</div>`,
      `<div class="bg-pandan-500/15 inset-ring inset-ring-lychee-400/20">Two fruits</div>`,
      `<p class="text-persimmon-300">Colored words</p>`,
      "",
    ].join("\n"),
  });
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /recipe/, "the rule ran");
});

test("recipe: the old checkbox, toggle and select recipes are reported, and each fix names the class", () => {
  const out = lint({
    "page.html": [
      `<input type="checkbox" class="col-start-1 row-start-1 appearance-none rounded-seed border border-white/10 bg-white/5 checked:border-persimmon-500 checked:bg-persimmon-500" />`,
      `<div class="group relative inline-flex w-11 sm:w-9 shrink-0 rounded-orb bg-white/5 p-0.5 inset-ring inset-ring-white/10 has-checked:bg-persimmon-500 transition-colors">`,
      `<select class="col-span-full row-start-1 appearance-none bg-transparent px-3 py-2 pr-8 text-body text-rambutan-100 focus:outline-hidden">`,
      "",
    ].join("\n"),
  });
  assert.equal(out.status, 1);
  const found = recipeFindings(out.stderr);
  assert.equal(found.length, 3, out.stderr);
  assert.match(found[0], /page\.html:1:.*\bcheckbox\b.*\bradio\b/);
  assert.match(found[1], /page\.html:2:.*\btoggle\b/);
  assert.match(found[2], /page\.html:3:.*\bselect\b/);
});

test("recipe: the form classes, and appearance-none on a control of your own, pass", () => {
  const out = lint({
    "page.html": [
      `<input type="checkbox" class="checkbox" /><input type="checkbox" role="switch" class="toggle" />`,
      `<span class="select"><select name="fruit"><option>Lychee</option></select></span>`,
      `<input type="range" class="appearance-none bg-fill" />`,
      "",
    ].join("\n"),
  });
  assert.equal(out.status, 0, out.stderr);
});

test("recipe: a tinted panel and a chip, each written as the guide's opacity pattern allows, pass", () => {
  // Section 15 offers a soft fill with its ring for a shape of an app's own. Only a badge's own type makes it a badge,
  // and only a fixed width makes a pill that fills when checked a toggle's track.
  const out = lint({
    "page.html": [
      `<section class="rounded-lychee bg-pandan-500/15 p-4 text-pandan-200 inset-ring inset-ring-pandan-400/20">Synced an hour ago</section>`,
      `<div class="rounded-grape p-3 text-persimmon-300 inset-ring inset-ring-persimmon-400/30">A note</div>`,
      `<label class="inline-flex items-center rounded-orb px-3 py-1 text-label has-checked:bg-accent-fill has-checked:text-on-accent-fill"><input type="checkbox" class="sr-only" />Photos</label>`,
      "",
    ].join("\n"),
  });
  assert.equal(out.status, 0, out.stderr);
});

test("recipe and animation: a comment that names a recipe or a stock animation is words, not code", () => {
  const out = lint({
    "notes.ts": [
      "// The old row used animate-pulse while it loaded.",
      "/* It was bg-pandan-500/15 text-label-sm inset-ring-pandan-400/20 before the badge class. */",
      "export const loading = true;",
      "",
    ].join("\n"),
  });
  assert.equal(out.status, 0, out.stderr);
});

test("a class a message tells an app to write is one the theme has", () => {
  // The message for `animate-pulse` named `skeleton` a plan before the class existed.
  const css = readFileSync(new URL("../src/styles/components.css", import.meta.url), "utf8");
  const out = lint({ "page.html": `<p class="animate-pulse">a</p>\n<p class="animate-spin">b</p>\n` });
  const named = [...out.stderr.matchAll(/use the (\w[\w-]*) class/g)].map((match) => match[1]);
  assert.ok(named.includes("skeleton") && named.includes("spinner"), `the messages name ${named.join(", ") || "no class"}`);
  for (const name of named) assert.match(css, new RegExp(`\\n  \\.${name} \\{`), `the linter names ${name}, which the theme does not have`);
});
