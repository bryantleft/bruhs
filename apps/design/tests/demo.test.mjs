// A demo holds its markup once. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const SRC = new URL("../src/", import.meta.url);
function sources(folder) {
  return readdirSync(new URL(folder, SRC), { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && /\.(astro|tsx)$/.test(entry.name))
    .map((entry) => new URL(`${entry.parentPath ?? entry.path}/${entry.name}`, "file://"));
}
const files = [...sources("pages/"), ...sources("components/")];

/** The text of a tag from its `<Name` to the `>` that closes it, minding braces and quotes inside attributes. */
function tagAt(text, start) {
  let depth = 0;
  let quote = "";
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === quote && text[i - 1] !== "\\") quote = "";
    } else if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
    else if (ch === ">" && depth === 0) return text.slice(start, i + 1);
  }
  throw new Error("a tag never closes");
}

/** Pages still waiting to move onto Demo. Empty once every page has moved, and then the old component must be gone. */
const STILL_ON_EXAMPLE = ["dither.astro"];

test("nothing but the pages still to move asks for the old example component", () => {
  for (const file of files) {
    if (STILL_ON_EXAMPLE.some((name) => file.pathname.endsWith(`/${name}`)) || file.pathname.endsWith("/Example.astro")) continue;
    assert.doesNotMatch(readFileSync(file, "utf8"), /<Example\b|components\/Example/, file.pathname);
  }
  if (!STILL_ON_EXAMPLE.length) assert.equal(existsSync(new URL("components/Example.astro", SRC)), false);
});

test("no page gives a demo its markup twice", () => {
  let demos = 0;
  for (const file of files) {
    if (file.pathname.endsWith("/Demo.astro")) continue;
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(/<Demo\b/g)) {
      const tag = tagAt(text, match.index);
      assert.ok(tag.endsWith("/>"), `${file.pathname}: a <Demo> has children. Its markup is its \`code\` alone.`);
      assert.match(tag, /\scode=/, `${file.pathname}: a <Demo> has no code`);
      demos += 1;
    }
  }
  assert.ok(demos >= 12, `only ${demos} demos found`);
});
