// A chat answer is long text, set by the theme's prose. These render an answer through the app's own message
// component, the way the chat does, and read the markup it makes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
/** @type {import("vite").ViteDevServer} */
let vite;
/** @type {(content: string) => string} */
let render;

before(async () => {
  // Vite loads the component as the app's build does: TypeScript, JSX and the @/ paths. It serves no page.
  vite = await createServer({
    configFile: false,
    root,
    resolve: { tsconfigPaths: true },
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
    logLevel: "error",
    optimizeDeps: { noDiscovery: true },
  });
  const { default: BruhMessage } = await vite.ssrLoadModule("/app/components/messages/bruh-message.tsx");
  render = (content) => renderToStaticMarkup(createElement(BruhMessage, { content }));
});
after(() => vite?.close());

/** An answer with one of everything the app draws. */
const ANSWER = [
  "Run this:",
  "",
  "1. Install it",
  "   ```bash",
  "   pnpm add x",
  "   ```",
  "2. Then `start` it",
  "",
  "- One",
  "- Two",
  "",
  "### Done",
  "",
  "A **bold** word.",
  "",
  "```",
  "no language",
  "```",
].join("\n");

/** What sits inside the prose wrapper of a rendered answer. */
function textOf(html) {
  const open = '<div class="prose prose-sm">';
  const from = html.indexOf(open);
  assert.ok(from >= 0, "the answer is not wrapped in prose prose-sm");
  let depth = 1;
  const tags = /<(\/?)div\b[^>]*>/g;
  tags.lastIndex = from + open.length;
  for (let tag = tags.exec(html); tag; tag = tags.exec(html)) {
    depth += tag[1] ? -1 : 1;
    if (depth === 0) return html.slice(from + open.length, tag.index);
  }
  throw new Error("the prose wrapper never closes");
}

test("an answer's text is wrapped in the theme's prose, in the small size", () => {
  const text = textOf(render(ANSWER));
  for (const part of ["<p>", "<ol", "<ul>", "<h3>", '<div class="code-block']) assert.ok(text.includes(part), `the long text holds no ${part}`);
});

test("paragraphs, lists, headings and bold text carry no class of their own", () => {
  // The code block's own parts are divs, spans and a button. These are the tags long text is made of, and a class on
  // a list or a link would take it out of the theme's long text altogether.
  assert.deepEqual(textOf(render(ANSWER)).match(/<(?:p|ul|ol|li|h[1-6]|strong|em|a)\b[^>]*\bclass=[^>]*>/g) ?? [], []);
});

test("an answer holds no raw neutral", () => {
  const neutral = /\b(?:text|bg|border)-(?:rambutan|longan)-\d+/g;
  assert.deepEqual(textOf(render(ANSWER)).match(neutral) ?? [], []);
  // And none waits in a branch this answer did not take.
  assert.deepEqual(readFileSync(new URL("../app/components/messages/blocks.tsx", import.meta.url), "utf8").match(neutral) ?? [], []);
});

test("an ordered list counts for itself, from where the answer starts it", () => {
  const text = textOf(render("3. three\n4. four"));
  assert.match(text, /<ol start="3">/);
  assert.doesNotMatch(text, /[34]\./, "the app writes the numbers too");
});

test("the code block keeps its language and its copy button", () => {
  const text = textOf(render(ANSWER));
  assert.match(text, /<span class="text-code-sm text-fg-tertiary">bash<\/span>/);
  assert.equal(text.match(/<button type="button" aria-label="Copy code"/g)?.length, 2);
});

test("the highlighter's pre sits in the code block's frame and keeps its focus ring", () => {
  const text = textOf(render(ANSWER));
  const blocks = [...text.matchAll(/<div class="code-block[^"]*">[\s\S]*?<pre style="([^"]*)"/g)].map((match) => match[1]);
  assert.equal(blocks.length, 2, "a pre is not inside a code block");
  for (const style of blocks) {
    // The theme's long text leaves a pre inside a code block alone, so there is no frame to undo. The pre scrolls, which
    // makes it a stop for the Tab key, and turning its outline off would hide where the keyboard is.
    assert.doesNotMatch(style, /outline:\s*none/);
    assert.doesNotMatch(style, /box-shadow|border-radius/);
    // The frame clips what is outside it, so the ring is drawn inside the pre's edge.
    assert.match(style, /outline-offset:\s*-2px/);
    assert.match(style, /background:\s*transparent/);
    assert.match(style, /margin:\s*0/);
  }
});

test("inline code that copies on a press is styled by prose alone", () => {
  const text = textOf(render(ANSWER));
  const button = text.match(/<button type="button" title="Copy" class="([^"]*)"><code>start<\/code><\/button>/);
  assert.ok(button, "inline code is not a button that copies");
  assert.doesNotMatch(text, /\bcode-inline\b/);
  // A button is one box and can't run on from line to line as text does. Held to the width of its line, a long path
  // inside it breaks. Without that it is as wide as its longest part, and ran out of the answer on a phone. Its lines
  // start at the left, where a button would center them.
  const classes = button[1].split(" ");
  for (const name of ["max-w-full", "text-left"]) assert.ok(classes.includes(name), `the button has no ${name}`);
});
