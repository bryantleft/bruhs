// A demo's code is read back from the demo: what the page prints under a demo is the markup that is in it, at load
// and after anything inside it changes. Run with: pnpm run build && pnpm run test:browser
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { after, before, describe, test } from "node:test";
import { pages } from "../../src/site/pages.ts";
import { findChrome, launch } from "./drive.mjs";

const skip = findChrome() ? false : "no Chrome on this machine: set CHROME_PATH to run the browser tests";
/** The site's reader, as a page can import it: the module has no imports and only types to take out. */
const READER = `data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(readFileSync(new URL("../../src/site/read-html.ts", import.meta.url), "utf8"))).toString("base64")}`;
const WITH_DEMOS = pages.map((page) => page.path).filter((path) => ["/buttons", "/badges", "/code", "/dither", "/feedback", "/forms", "/icons", "/navigation", "/overlays", "/tables"].includes(path));

describe("a demo's code, read back from the demo", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());
  const open = async (route, options) => {
    await desk.open(route, options);
    await desk.run(`import(${JSON.stringify(READER)}).then((reader) => { window.readHtml = reader.readHtml; })`);
    await desk.until("typeof window.readHtml === 'function'");
  };
  /** What a demo prints, as text. */
  const PRINTED = (demo) => `${demo}.querySelector("[data-demo-code]").textContent`;

  test("the reader writes markup as the site writes it: a void element closed, a bare attribute bare, and signs escaped", async () => {
    await open("/buttons");
    const read = (markup) => desk.run(`(() => { const host = document.createElement("div"); host.innerHTML = ${JSON.stringify(markup)}; return window.readHtml(host); })()`);
    for (const markup of [
      '<input type="checkbox" class="checkbox" checked disabled />',
      '<img src="/a.png" alt="A fruit" />\n<hr class="dither-rule" />',
      '<p class="text-body-sm">Scan &amp; clean, where a &lt;tag&gt; is named</p>',
      '<!-- A note -->\n<button type="button" class="btn" aria-label="Say &quot;hi&quot;">Go</button>',
      '<p>One&nbsp;GB</p>',
      '<details class="disclosure" open>\n  <summary>More</summary>\n  <p>Words</p>\n</details>',
      '<table class="table">\n  <thead>\n    <tr>\n      <th scope="col">Name</th>\n    </tr>\n  </thead>\n  <tbody>\n    <tr>\n      <td>Xcode</td>\n    </tr>\n  </tbody>\n</table>',
    ]) {
      assert.equal(await read(markup), markup);
    }
  });

  test("at load, every demo of every page reads back as exactly what is printed under it", async () => {
    let count = 0;
    for (const path of WITH_DEMOS) {
      await open(path);
      // One that moves by itself keeps the code it was written with, and has a test of its own.
      const got = JSON.parse(await desk.run(`JSON.stringify([...document.querySelectorAll("[data-demo]:not(:has([data-demo-still]))")].map((demo) => [window.readHtml(demo.querySelector("[data-demo-preview]")), ${PRINTED("demo")}]))`));
      assert.ok(got.length > 0, `${path} has no demo`);
      for (const [at, [read, printed]] of got.entries()) {
        assert.equal(read, printed, `${path}: demo ${at + 1} does not read back as it is printed`);
        count += 1;
      }
    }
    assert.ok(count >= 40, `only ${count} demos`);
  });

  test("when the script chooses another tab, the code says so, and Copy HTML copies what the code says", async () => {
    await open("/navigation");
    const DEMO = `document.querySelector('[data-demo]:has([data-demo-preview] [role="tablist"])')`;
    const before = await desk.run(PRINTED(DEMO));
    await desk.run(`${DEMO}.querySelector('[role="tab"][aria-selected="true"]').focus()`);
    await desk.key("ArrowRight");
    await desk.until(`${PRINTED(DEMO)} !== ${JSON.stringify(before)}`);
    const now = await desk.run(PRINTED(DEMO));
    assert.equal(now, await desk.run(`window.readHtml(${DEMO}.querySelector("[data-demo-preview]"))`));
    const tabs = [...now.matchAll(/<button type="button" class="tab" role="tab"[^>]*>/g)].map((found) => found[0]);
    assert.match(tabs[0], /aria-selected="false"/);
    assert.match(tabs[0], /tabindex="-1"/);
    assert.match(tabs[1], /aria-selected="true"/);
    // The code is still colored: a tag's name and a value are runs of their own.
    assert.ok(Number(await desk.run(`${DEMO}.querySelectorAll('[data-demo-code] span[style*="--shiki-token-string-expression"]').length`)) > 10);
    assert.equal(await desk.run(`${DEMO}.querySelectorAll("[data-demo-code] pre.shiki").length`), 1);
    await desk.click(`[data-demo]:has([data-demo-preview] [role="tablist"]) [data-demo-copy]`);
    assert.equal(JSON.parse(await desk.run("JSON.stringify(window.__copied)")).at(-1), now);
  });

  test("what is no markup changes no code: a box that is checked is still written as it was", async () => {
    await open("/forms");
    const DEMO = `document.querySelector('[data-demo]:has([data-demo-preview] input.checkbox)')`;
    const before = await desk.run(PRINTED(DEMO));
    await desk.run(`${DEMO}.querySelector("[data-demo-preview] input.checkbox:not(:checked):not(:disabled)").click()`);
    await desk.sleep(150);
    assert.equal(await desk.run(PRINTED(DEMO)), before);
  });

  test("a demo that is folded says how many lines it now has", async () => {
    await open("/overlays");
    const DEMO = `document.querySelector('[data-demo]:has([data-demo-preview] dialog.palette)')`;
    const lines = () => desk.run(`${DEMO}.querySelector("[data-demo-lines]").textContent`);
    const first = Number(await lines());
    assert.equal(first, (await desk.run(PRINTED(DEMO))).split("\n").length);
    // One more line of markup in the demo is one more line of code.
    await desk.run(`${DEMO}.querySelector("[data-demo-preview]").append("\\n", Object.assign(document.createElement("p"), { textContent: "One more" }))`);
    await desk.until(`Number(${DEMO}.querySelector("[data-demo-lines]").textContent) === ${first + 1}`);
  });

  test("a demo that moves by itself keeps the code it was written with", async () => {
    // The level meter on the Dither page is turned by the page every few hundred milliseconds. Code that followed it
    // would never hold still to be read or copied.
    await open("/dither");
    const DEMO = `document.querySelector('[data-demo]:has([data-demo-preview] .braille-meter)')`;
    const before = await desk.run(PRINTED(DEMO));
    assert.match(before, /aria-valuenow="2"/);
    const SEEN = `${DEMO}.querySelector(".braille-meter").getAttribute("aria-valuenow") + ":" + ${DEMO}.querySelectorAll(".braille-meter [data-lit]").length`;
    const first = await desk.run(SEEN);
    await desk.until(`${SEEN} !== ${JSON.stringify(first)}`, { timeout: 15000 });
    await desk.sleep(100);
    assert.equal(await desk.run(PRINTED(DEMO)), before, "the code followed a demo that moves by itself");
    assert.equal(await desk.run(`${DEMO}.querySelector("[data-demo-copy]").dataset.copyText`), before);
  });

  test("with script off a demo shows its markup and its code, as they were built", async () => {
    await desk.open("/buttons", { script: false });
    const got = JSON.parse(await desk.run(`JSON.stringify([...document.querySelectorAll("[data-demo]")].map((demo) => [demo.querySelector("[data-demo-preview]").children.length > 0, demo.querySelector("[data-demo-code]").textContent.length > 20]))`));
    assert.ok(got.length >= 3);
    for (const pair of got) assert.deepEqual(pair, [true, true]);
  });
});
