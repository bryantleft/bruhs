import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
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
  assert.match(lines[2], /"icon-zzqqxx": no such icon\. Find one at design\.bruhs\.dev\/icons/);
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
