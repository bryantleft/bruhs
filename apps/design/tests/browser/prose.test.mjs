// What long text does around the things an author puts in it: a component, a block inside a list item, a word too
// long for its line. Run with: pnpm run build && pnpm run test:browser
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { findChrome, launch } from "./drive.mjs";

const skip = findChrome() ? false : "no Chrome on this machine: set CHROME_PATH to run the browser tests";

describe("long text, in a browser", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
    await desk.open("/typography");
  });
  after(() => desk?.close());

  /**
   * Puts markup into the page, reads from it with an expression that is given the host element as `host`, and takes it
   * out again. The host is 358px wide: the text column of a phone.
   */
  async function inPage(markup, expression) {
    return JSON.parse(
      await desk.run(`(() => {
        const host = document.createElement('div');
        host.style.cssText = 'position:absolute;left:0;top:0;width:358px';
        host.innerHTML = ${JSON.stringify(markup)};
        document.body.append(host);
        const px = (value) => Number.parseFloat(value);
        const style = (selector) => getComputedStyle(host.querySelector(selector));
        try { return JSON.stringify((${expression})(host, style, px)); } finally { host.remove(); }
      })()`),
    );
  }

  test("a button that is a link looks inside long text as it does outside", async () => {
    const read = `(host, style) => ['[data-in]', '[data-out]'].map((selector) => { const s = style(selector); return [s.color, s.backgroundColor, s.textDecorationLine]; })`;
    const [inside, outside] = await inPage('<div class="prose"><p><a data-in class="btn btn-primary" href="#">Get started</a></p></div><p><a data-out class="btn btn-primary" href="#">Get started</a></p>', read);
    assert.deepEqual(inside, outside);
    // A plain link still takes the look of a link.
    const [plain] = await inPage('<div class="prose"><p><a data-in href="#">Read on</a></p></div><p data-out></p>', read);
    assert.equal(plain[2], "underline");
    assert.notEqual(plain[0], inside[0]);
  });

  test("a list that is a component keeps its own shape inside long text", async () => {
    const read = `(host, style) => ['[data-in]', '[data-out]'].map((selector) => { const s = style(selector); return [s.display, s.flexDirection, s.listStyleType, s.paddingLeft, s.rowGap, s.maxWidth]; })`;
    const [inside, outside] = await inPage('<div class="prose"><ul data-in class="segmented"><li class="segmented-item">Day</li><li class="segmented-item">Week</li></ul></div><ul data-out class="segmented"><li class="segmented-item">Day</li><li class="segmented-item">Week</li></ul>', read);
    assert.deepEqual(inside, outside);
    // A plain list is still a list of the text.
    const [plain] = await inPage('<div class="prose"><ul data-in><li>One</li></ul></div><p data-out></p>', read);
    assert.deepEqual(plain.slice(1, 3), ["column", "disc"]);
  });

  test("a block inside a list item or a quote keeps a space of its own, smaller than the text's", async () => {
    // The small size, where the space between the text's own blocks is 16px.
    const markup = `<div class="prose prose-sm">
      <p>Do this.</p>
      <ol data-loose>
        <li><span>Run it</span><div data-after-words class="code-block">pnpm dev</div><span>and wait.</span></li>
        <li><p data-first>One paragraph.</p><p data-second>And another.</p></li>
        <li>Then this<pre data-pre><code>ls</code></pre></li>
      </ol>
      <ul data-tight><li>One</li><li>Two</li></ul>
      <blockquote><p data-quote-first>A quote.</p><p data-quote-second>Its second paragraph.</p></blockquote>
    </div>`;
    const got = await inPage(
      markup,
      `(host, style, px) => ({
        top: px(style('.prose > ol').marginTop),
        afterWords: [px(style('[data-after-words]').marginTop), px(style('[data-after-words]').marginBottom)],
        first: px(style('[data-first]').marginTop),
        second: px(style('[data-second]').marginTop),
        pre: px(style('[data-pre]').marginTop),
        loose: px(style('[data-loose]').rowGap),
        tight: px(style('[data-tight]').rowGap),
        quote: [px(style('[data-quote-first]').marginTop), px(style('[data-quote-second]').marginTop)],
        // What is seen: from the foot of the words to the head of the block under them.
        seen: host.querySelector('[data-after-words]').getBoundingClientRect().top - host.querySelector('[data-loose] span').getBoundingClientRect().bottom,
      })`,
    );
    assert.equal(got.top, 16, "the text's own blocks are not 16px apart, so the rest proves nothing");
    assert.deepEqual(got.afterWords, [8, 8], "a block after bare words in a list item");
    assert.equal(got.first, 0, "the first paragraph of a list item");
    assert.equal(got.second, 8, "the second paragraph of a list item");
    assert.equal(got.pre, 8, "a pre in a list item");
    assert.deepEqual(got.quote, [0, 8], "the paragraphs of a quote");
    // A list whose items hold blocks sets them further apart than the blocks inside them, and a plain list stays close.
    assert.equal(got.loose, 12);
    assert.equal(got.tight, 7);
    assert.ok(got.seen >= 6, `a block sits ${got.seen}px under the words above it`);
  });

  test("a word too long for its line breaks, in a heading as in a paragraph", async () => {
    const word = "packages/ui/src/styles/".repeat(8);
    const widths = await inPage(`<div class="prose"><h2>${word}</h2><p>${word}</p><ul><li>${word}</li></ul><blockquote><p>${word}</p></blockquote></div>`, `(host) => [host.scrollWidth, host.clientWidth]`);
    assert.ok(widths[0] <= widths[1], `the text is ${widths[0]}px wide in a column of ${widths[1]}px`);
  });

  test("a pre inside a code block takes its frame from the code block, and a bare pre from long text", async () => {
    const read = `(host, style) => ['[data-in] pre', '[data-bare]'].map((selector) => { const s = style(selector); return [s.boxShadow, s.paddingLeft, s.borderTopLeftRadius]; })`;
    const [inBlock, bare] = await inPage('<div class="prose"><div data-in class="code-block" style="padding:0"><pre><code>one frame</code></pre></div><pre data-bare><code>one frame</code></pre></div>', read);
    assert.deepEqual(inBlock, ["none", "0px", "0px"], "the pre takes a second frame inside the code block's");
    assert.notEqual(bare[0], "none", "a bare pre has no frame");
    assert.equal(bare[1], "20px");
  });
});
