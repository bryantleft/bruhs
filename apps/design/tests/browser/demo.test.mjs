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

describe("a demo's controls", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());
  /** The demo in a section of the page, by its place among that section's demos. */
  const DEMO = (section, at = 0) => `document.querySelectorAll('section[aria-labelledby="${section}-name"] [data-demo]')[${at}]`;
  const printed = (demo) => desk.run(`${demo}.querySelector("[data-demo-code]").textContent`);
  const classes = (demo, selector) => desk.run(`JSON.stringify([...${demo}.querySelectorAll('[data-demo-preview] ${selector}')].map((found) => found.className))`).then(JSON.parse);
  /** Presses the item of a choice that carries a name, or flips a switch by its words. */
  const pick = (demo, label, name) => desk.run(`[...${demo}.querySelectorAll('[data-demo-pick][aria-label="${label}"] button')].find((item) => item.textContent.trim() === ${JSON.stringify(name)}).click()`);
  const flip = (demo, words) => desk.run(`[...${demo}.querySelectorAll("[data-demo-controls] label.choice")].find((label) => label.textContent.trim() === ${JSON.stringify(words)}).querySelector("input").click()`);
  const pressed = (demo, label) => desk.run(`[...${demo}.querySelectorAll('[data-demo-pick][aria-label="${label}"] button')].filter((item) => item.getAttribute("aria-pressed") === "true").map((item) => item.textContent.trim()).join()`);

  test("every control names something its demo holds, and shows at load what the demo is set to", async () => {
    for (const path of ["/buttons", "/badges", "/feedback", "/forms", "/tables"]) {
      await desk.open(path);
      const got = JSON.parse(await desk.run(`JSON.stringify([...document.querySelectorAll("[data-demo-controls] [data-on]")].map((control) => [control.dataset.on, control.closest("[data-demo]").querySelectorAll("[data-demo-preview] " + control.dataset.on).length]))`));
      assert.ok(got.length > 0, `${path} has no control`);
      for (const [on, count] of got) assert.ok(count > 0, `${path}: nothing in the demo matches ${on}`);
    }
    await desk.open("/buttons");
    assert.equal(await pressed(DEMO("tones"), "Size"), "Default");
    await desk.open("/feedback");
    assert.equal(await pressed(DEMO("alert"), "Tone"), "Critical");
  });

  test("a choice of one puts its class on every thing it names, the code follows, and the first choice takes it away again", async () => {
    await desk.open("/buttons");
    const demo = DEMO("tones");
    const before = await printed(demo);
    await pick(demo, "Size", "Small");
    await desk.until(`${demo}.querySelector("[data-demo-code]").textContent !== ${JSON.stringify(before)}`);
    for (const name of await classes(demo, ".btn")) assert.match(name, /\bbtn-sm\b/);
    const small = await printed(demo);
    assert.equal((small.match(/class="btn btn-[a-z-]+ btn-sm"/g) ?? []).length, 6);
    assert.equal(await pressed(demo, "Size"), "Small");
    await pick(demo, "Size", "Default");
    await desk.until(`${demo}.querySelector("[data-demo-code]").textContent === ${JSON.stringify(before)}`);
  });

  test("a switch writes its attribute bare, or with its value, and off puts each thing back as it was written", async () => {
    await desk.open("/buttons");
    let demo = DEMO("tones");
    const before = await printed(demo);
    await flip(demo, "Disabled");
    await desk.until(`${demo}.querySelectorAll("[data-demo-preview] .btn:disabled").length === 6`);
    assert.equal(((await printed(demo)).match(/ disabled>/g) ?? []).length, 6);
    await flip(demo, "Disabled");
    await desk.until(`${demo}.querySelector("[data-demo-code]").textContent === ${JSON.stringify(before)}`);
    // One that was written disabled is still disabled when the switch goes off.
    await desk.open("/forms");
    demo = DEMO("checkbox");
    const boxes = await printed(demo);
    assert.equal((boxes.match(/ disabled /g) ?? []).length + (boxes.match(/ disabled>/g) ?? []).length, 1, "the demo no longer has one box written disabled, so this holds nothing");
    await flip(demo, "Disabled");
    await desk.until(`${demo}.querySelectorAll("[data-demo-preview] .checkbox:disabled").length === ${demo}.querySelectorAll("[data-demo-preview] .checkbox").length`);
    await flip(demo, "Disabled");
    await desk.until(`${demo}.querySelector("[data-demo-code]").textContent === ${JSON.stringify(boxes)}`);
    // An attribute with a value.
    demo = DEMO("text-input");
    await flip(demo, "Invalid");
    await desk.until(`${demo}.querySelectorAll('[data-demo-preview] .input[aria-invalid="true"]').length === ${demo}.querySelectorAll("[data-demo-preview] .input").length`);
    assert.match(await printed(demo), /aria-invalid="true"/);
  });

  test("a switch for a class adds it and takes it away", async () => {
    await desk.open("/tables");
    const demo = DEMO("table");
    assert.deepEqual(await classes(demo, "table"), ["table table-hover"]);
    await flip(demo, "Compact");
    await desk.until(`${demo}.querySelector("[data-demo-preview] table").classList.contains("table-compact")`);
    await flip(demo, "Hover");
    assert.deepEqual(await classes(demo, "table"), ["table table-compact"]);
    assert.match(await printed(demo), /<table class="table table-compact">/);
  });

  test("a choice of tone leaves the alert exactly one tone, or none", async () => {
    await desk.open("/feedback");
    const demo = DEMO("alert");
    for (const [name, tone] of [["Warning", "tone-warning"], ["Accent", "tone-accent"], ["None", ""], ["Critical", "tone-critical"]]) {
      await pick(demo, "Tone", name);
      const [alert] = await classes(demo, ".alert");
      assert.deepEqual(alert.split(" ").filter((part) => part.startsWith("tone-")), tone ? [tone] : [], name);
      assert.equal(await pressed(demo, "Tone"), name);
    }
    // And the tone is drawn: a warning's fill is not a critical one's.
    await pick(demo, "Tone", "Warning");
    const warning = await desk.run(`getComputedStyle(${demo}.querySelector("[data-demo-preview] .alert")).backgroundColor`);
    await pick(demo, "Tone", "Critical");
    assert.notEqual(await desk.run(`getComputedStyle(${demo}.querySelector("[data-demo-preview] .alert")).backgroundColor`), warning);
  });

  test("a demo takes an appearance of its own: light on a dark page, with increased contrast, and its code does not change", async () => {
    await desk.open("/buttons");
    const demo = DEMO("tones");
    const before = await printed(demo);
    const SEEN = `JSON.stringify((() => { const preview = ${demo}.querySelector("[data-demo-preview]"); const probe = (theme) => { const made = document.createElement("div"); made.dataset.theme = theme; made.style.backgroundColor = "var(--role-canvas)"; document.body.append(made); const color = getComputedStyle(made).backgroundColor; made.remove(); return color; }; return { theme: preview.dataset.theme ?? null, contrast: preview.dataset.contrast ?? null, fill: getComputedStyle(preview).backgroundColor, light: probe("light"), dark: probe("dark"), page: document.documentElement.dataset.theme ?? null, pressed: [...${demo}.querySelectorAll("[data-demo-theme] button")].filter((item) => item.getAttribute("aria-pressed") === "true").map((item) => item.dataset.value).join(), more: ${demo}.querySelector("[data-demo-contrast]").getAttribute("aria-pressed") }; })())`;
    let got = JSON.parse(await desk.run(SEEN));
    // At load it is drawn as the page is, and says so.
    assert.deepEqual([got.theme, got.pressed, got.more], [null, "dark", "false"]);
    await desk.run(`${demo}.querySelector('[data-demo-theme] [data-value="light"]').click()`);
    got = JSON.parse(await desk.run(SEEN));
    assert.deepEqual([got.theme, got.pressed, got.page], ["light", "light", null]);
    assert.equal(got.fill, got.light, "a light demo does not paint the light canvas");
    assert.notEqual(got.light, got.dark);
    await desk.run(`${demo}.querySelector("[data-demo-contrast]").click()`);
    got = JSON.parse(await desk.run(SEEN));
    assert.deepEqual([got.theme, got.contrast, got.more], ["light", "more", "true"]);
    await desk.sleep(100);
    assert.equal(await printed(demo), before, "the appearance a demo is drawn in is in its code");
    // No other demo of the page changed.
    assert.equal(await desk.run(`${DEMO("with-icons")}.querySelector("[data-demo-preview]").dataset.theme ?? null`), null);
  });

  test("Play runs what enters again and leaves nothing behind in the code", async () => {
    await desk.open("/feedback");
    const demo = DEMO("toast");
    const before = await printed(demo);
    await desk.sleep(600);
    assert.equal(await desk.run(`${demo}.querySelector("[data-demo-preview] .toast").getAnimations().length`), 0, "the toasts are still entering");
    await desk.run(`${demo}.querySelector("[data-demo-play]").click()`);
    const running = JSON.parse(await desk.run(`JSON.stringify([...${demo}.querySelectorAll("[data-demo-preview] .toast")].map((made) => made.getAnimations().map((animation) => animation.animationName).join()))`));
    assert.ok(running.length >= 3);
    for (const name of running) assert.equal(name, "bruhs-in");
    await desk.sleep(150);
    assert.equal(await printed(demo), before);
    assert.doesNotMatch(await desk.run(`${demo}.querySelector("[data-demo-preview]").innerHTML`), /style=/);
  });

  test("with script off no strip shows, and on a phone no strip widens its page", async () => {
    await desk.open("/buttons", { script: false });
    assert.equal(await desk.run(`[...document.querySelectorAll("[data-demo-controls]")].filter((strip) => strip.getClientRects().length).length`), 0);
    const phone = await launch();
    try {
      for (const path of ["/buttons", "/forms", "/feedback", "/tables"]) {
        await phone.open(path, { width: 390, height: 844, touch: true });
        assert.deepEqual(JSON.parse(await phone.run("JSON.stringify([document.documentElement.scrollWidth, [...document.querySelectorAll('[data-demo-controls]')].filter((strip) => strip.getClientRects().length).length > 0])")), [390, true], path);
      }
    } finally {
      await phone.close();
    }
  });
});

