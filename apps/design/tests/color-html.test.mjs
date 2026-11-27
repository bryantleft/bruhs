// The site's own coloring of a demo's HTML: that it loses no character, that each kind of token takes its color, and
// that it colors every character as the highlighter the site builds with does, so a page looks as it did.
import assert from "node:assert/strict";
import { test } from "node:test";
import { colorHtml } from "../src/site/color-html.ts";
import { highlight } from "../src/site/highlight.ts";

const NAME = "--shiki-token-string-expression";
const ATTRIBUTE = "--shiki-token-function";
const EQUALS = "--shiki-token-keyword";
const COMMENT = "--shiki-token-comment";
const PLAIN = "--shiki-foreground";

/** Both this function and the highlighter write a sign that HTML would read as a number: nothing else is escaped. */
const decode = (text) => text.replace(/&#x([0-9A-Fa-f]+);/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)));
/** What is printed, as text. */
const plain = (html) => decode(html.replace(/<[^>]*>/g, ""));
/** Each colored run of the result: its variable and its text. */
const tokens = (html) => [...html.matchAll(/<span style="color:var\((--[a-z-]+)\)">([^<]*)<\/span>/g)].map(([, color, text]) => [color, decode(text)]);
/** The color of every character that is not white space, in order: what a reader sees, whatever the spans are. */
function seen(html) {
  const inner = html.slice(html.indexOf("<code>") + 6, html.lastIndexOf("</code>"));
  const out = [];
  let color = PLAIN;
  for (const part of inner.split(/(<[^>]*>)/)) {
    if (part.startsWith("<span style=")) color = part.match(/var\((--[a-z-]+)\)/)[1];
    else if (part === "</span>") color = PLAIN;
    else if (!part.startsWith("<")) for (const letter of decode(part)) if (letter.trim()) out.push(`${letter} ${color}`);
  }
  return out;
}

const SAMPLES = [
  '<button type="button" class="btn btn-primary" disabled>Go</button>',
  '<input type="checkbox" class="checkbox" data-indeterminate />',
  '<!-- A note on what follows -->\n<p class="text-body-sm">Scan &amp; clean</p>',
  '<div class="field">\n  <label for="name">Name</label>\n  <input id="name" class="input" type="text" value="Ada" aria-invalid="true" />\n\n  <p class="field-error">Too short</p>\n</div>',
  '<details class="disclosure" open>\n  <summary>More</summary>\n  <p>Words, with a &lt;tag&gt; named in them.</p>\n</details>',
  '<meter class="meter" min="0" max="995" low="700" high="900" optimum="0" value="800">800 GB of 995 GB</meter>',
  '<a href="/icons" class="link">Phosphor\'s<span class="icon-arrow-up-right ml-1 size-3.5"></span></a>',
  // What an `on…` attribute holds is script, which the highlighter colors as a call.
  '<button type="button" class="btn btn-outline" onclick="trash.showModal()">Delete file</button>',
];

test("it loses no character: what it prints, as text, is the code", () => {
  for (const code of SAMPLES) assert.equal(plain(colorHtml(code)), code);
});

test("the result is a pre the site's stylesheet already colors, with a span to a line", () => {
  const html = colorHtml(SAMPLES[3]);
  assert.ok(html.startsWith('<pre class="shiki bruhs" style="background-color:var(--shiki-background);color:var(--shiki-foreground)"><code>'));
  assert.ok(html.endsWith("</code></pre>"));
  assert.equal((html.match(/<span class="line">/g) ?? []).length, SAMPLES[3].split("\n").length);
  // An empty line is a line too, and holds nothing.
  assert.ok(html.includes('<span class="line"></span>'));
});

test("a tag's name and a value take one color, an attribute's name another, and the sign between them a third", () => {
  assert.deepEqual(tokens(colorHtml(SAMPLES[0])), [
    [PLAIN, "<"],
    [NAME, "button"],
    [ATTRIBUTE, " type"],
    [EQUALS, "="],
    [NAME, '"button"'],
    [ATTRIBUTE, " class"],
    [EQUALS, "="],
    [NAME, '"btn btn-primary"'],
    [ATTRIBUTE, " disabled"],
    [PLAIN, ">Go</"],
    [NAME, "button"],
    [PLAIN, ">"],
  ]);
});

test("two attribute names side by side are two runs, as the highlighter leaves them, since a browser shapes each run by itself", async () => {
  const code = '<div id="file-menu" popover class="popover w-64">';
  const runs = (html) => tokens(html).map(([, text]) => text);
  assert.deepEqual(runs(colorHtml(code)), runs(await highlight(code, "html")));
  assert.ok(runs(colorHtml(code)).includes(" popover") && runs(colorHtml(code)).includes(" class"));
});

test("a comment is one quiet run, and a void element's close is plain", () => {
  assert.deepEqual(tokens(colorHtml(SAMPLES[2])).slice(0, 1), [[COMMENT, "<!-- A note on what follows -->"]]);
  assert.deepEqual(tokens(colorHtml(SAMPLES[1])).at(-1), [PLAIN, " />"]);
});

test("nothing in the code can end the block or start an element", () => {
  const html = colorHtml('<p title="</code></pre><script>alert(1)</script>">&lt;b&gt; & <i></p>');
  const inner = html.slice(html.indexOf("<code>") + 6, html.lastIndexOf("</code>"));
  assert.doesNotMatch(inner.replace(/<\/?span[^>]*>/g, ""), /[<]/);
  assert.doesNotMatch(inner, /<script|<\/code|<\/pre/);
});

test("it colors every character as the highlighter the site builds with does", async () => {
  for (const code of SAMPLES) assert.deepEqual(seen(colorHtml(code)), seen(await highlight(code, "html")), code);
});
