// A chat answer is long text, set by the theme's prose. These read the sources, since the components can't render
// under node --test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const message = read("../app/components/messages/bruh-message.tsx");
const blocks = read("../app/components/messages/blocks.tsx");

test("a message's text is wrapped in the theme's prose, in the small size", () => {
  assert.match(message, /<div className="prose prose-sm">\s*\{tokens\.map\(/);
});

test("paragraphs, lists, headings and plain text carry no class of their own", () => {
  // The code block's own parts are divs, spans and a button: these are the tags long text is made of.
  for (const tag of ["p", "ul", "ol", "li", "h3", "strong", "Tag"]) {
    assert.doesNotMatch(blocks, new RegExp(`<${tag}\\b[^>]*\\bclassName=`), `<${tag}> has a class`);
  }
});

test("the blocks hold no raw neutral", () => {
  assert.deepEqual(blocks.match(/\b(?:text|bg|border)-(?:rambutan|longan)-\d+/g) ?? [], []);
});

test("an ordered list counts for itself, from where the answer starts it", () => {
  assert.match(blocks, /<ol start=\{/);
  assert.doesNotMatch(blocks, /\{number\}\./);
});

test("the code block keeps its language and its copy button", () => {
  assert.match(blocks, /langIcon\(highlightedLang\)/);
  assert.match(blocks, /aria-label=\{isChecked \? "Copied" : "Copy code"\}/);
});

test("the code block keeps one frame inside long text", () => {
  // prose frames any pre. This one sits in a frame of its own, so the highlighter's pre takes none.
  const pre = blocks.match(/\[PRE\]: \{([^}]*)\}/)?.[1] ?? "";
  assert.match(pre, /boxShadow: "none"/);
  assert.match(pre, /borderRadius: 0/);
});

test("inline code that copies on a press is styled by prose alone", () => {
  assert.doesNotMatch(blocks, /className="[^"]*\bcode-inline\b/);
});
