import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (name: string): string => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const guide = read("AGENTS.md");

/** What a recipe says while its colours are tuned for dark alone. The docs site shows such a recipe in a dark island. */
const DARK_ONLY = "This recipe is dark-only until it becomes a class.";
const RAW_NEUTRAL = /(?:longan|rambutan)-\d{2,3}|(?<![\w-])white(?:\/\d+)?(?![\w-])/;

/** The guide's `###` sections, or its `##` sections where one has no `###`: the unit a recipe's note covers. */
function sections(markdown: string): { title: string; body: string }[] {
  const out: { title: string; body: string }[] = [];
  for (const line of markdown.split("\n")) {
    if (/^#{2,3} /.test(line)) out.push({ title: line.replace(/^#+ /, ""), body: "" });
    else if (out.length) out[out.length - 1].body += `${line}\n`;
  }
  return out;
}

const fenced = (body: string): string[] => [...body.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].flatMap((match) => match[1].split("\n"));

test("no snippet in the guide holds a raw neutral, unless its recipe says it is dark-only", () => {
  const found: string[] = [];
  for (const { title, body } of sections(guide)) {
    if (body.includes(DARK_ONLY)) continue;
    for (const line of fenced(body)) if (RAW_NEUTRAL.test(line)) found.push(`${title}: ${line.trim().slice(0, 90)}`);
  }
  assert.deepEqual(found, []);
});

test("the guide's words name a raw neutral utility only where the palette is the subject or the recipe is dark-only", () => {
  // Advice such as "text-rambutan-200 is fine on inline code" sends a reader to a class the linter then flags.
  const utility = /`[^`]*\b(?:bg|text|border|ring|inset-ring|outline|fill|stroke|divide|decoration|accent|caret)-(?:(?:longan|rambutan)-\d{2,3}|white)(?:\/\d+)?[^`]*`/;
  const found: string[] = [];
  for (const { title, body } of sections(guide)) {
    if (body.includes(DARK_ONLY) || title === "Utilities") continue;
    for (const line of body.replace(/```[^\n]*\n[\s\S]*?```/g, "").split("\n")) if (utility.test(line)) found.push(`${title}: ${line.trim().slice(0, 90)}`);
  }
  assert.deepEqual(found, []);
});

test("only a recipe with a colour tuned for dark is marked dark-only", () => {
  // The note must not spread to a section that would render in light as it stands.
  const fruit = /(?:lychee|persimmon|durian|pandan|blueberry|mangosteen|dragonfruit)-\d{2,3}/;
  for (const { title, body } of sections(guide)) {
    if (!body.includes(DARK_ONLY)) continue;
    assert.ok(fenced(body).some((line) => RAW_NEUTRAL.test(line) || fruit.test(line)), `${title} is marked dark-only but names no raw colour`);
  }
});

test("the guide, the readme and the changelog spell color one way", () => {
  for (const [name, text] of [["AGENTS.md", guide], ["README.md", read("README.md")], ["CHANGELOG.md", read("CHANGELOG.md")]] as const) {
    const lines = text.split("\n").flatMap((line, index) => (/colour|\bgrey/i.test(line) ? [`${name}:${index + 1}`] : []));
    assert.deepEqual(lines, []);
  }
});
