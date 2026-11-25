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
