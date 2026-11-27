// What only a browser can show of the type: a real slant, a stand-in as wide as the font, which font files a page
// fetches, an emoji's color. Run with: pnpm run build && pnpm run test:browser
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { findChrome, launch } from "./drive.mjs";
import { decode, inkOf, isColored, leanOf } from "./png.mjs";

const skip = findChrome() ? false : "no Chrome on this machine: set CHROME_PATH to run the browser tests";
/** The stand-in a Mac uses. Other systems have other fonts, each fitted by the same sum. */
const hasMenlo = existsSync("/System/Library/Fonts/Menlo.ttc");
const SETS = ["ss01", "ss02", "ss03", "ss04", "ss05", "ss06", "ss07", "ss08", "ss09"];

/** A computed font-feature-settings as a record of each feature and whether it is on. */
const featuresIn = (computed) =>
  Object.fromEntries(
    computed === "normal"
      ? []
      : computed.split(",").map((part) => {
          const [, tag, value] = part.trim().match(/^"([\w ]{4})"(?:\s+(\w+))?$/) ?? [];
          assert.ok(tag, `can't read ${part} in ${computed}`);
          return [tag, value === undefined || value === "on" ? 1 : value === "off" ? 0 : Number(value)];
        }),
  );

/** The features a computed font-feature-settings turns on, in order. */
const on = (computed) =>
  Object.entries(featuresIn(computed))
    .filter(([, value]) => value)
    .map(([tag]) => tag)
    .sort();

/** How many pixels two pictures of one size differ in by more than a little. */
function differenceOf(a, b) {
  assert.deepEqual([a.width, a.height], [b.width, b.height], "the two pictures are not one size");
  let count = 0;
  for (let i = 0; i < a.data.length; i += a.channels) if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 150) count += 1;
  return count;
}

describe("type, in a browser", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());

  /**
   * A picture of some markup set large in the page, white on black, in the page's own styles. The element marked
   * `data-probe` is what is captured. The markup is taken out again.
   */
  async function pictureOf(markup) {
    await desk.run(`(() => {
      const host = document.createElement('div');
      host.id = 'type-probe';
      host.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;padding:32px;background:#000;color:#fff;font-size:160px;line-height:1.3';
      host.innerHTML = ${JSON.stringify(markup)};
      document.body.append(host);
    })()`);
    try {
      await desk.run("document.fonts.ready");
      await desk.until("[...document.fonts].every((face) => face.status !== 'loading')");
      await desk.run("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))");
      const box = JSON.parse(await desk.run(`(() => { const r = document.querySelector('#type-probe [data-probe]').getBoundingClientRect(); return JSON.stringify({ x: r.left, y: r.top, width: r.width, height: r.height }); })()`));
      const { data } = await desk.send("Page.captureScreenshot", { format: "png", clip: { ...box, scale: 2 } });
      return decode(Buffer.from(data, "base64"));
    } finally {
      await desk.run("document.getElementById('type-probe')?.remove()");
    }
  }
  /** One letter with a plain upright stem, inside whatever wraps it. */
  const stem = (open, close = "") => `${open}<span data-probe style="display:inline-block;padding:0 40px">H</span>${close}`;
  const fontsFetched = () => desk.run(`performance.getEntriesByType('resource').map((entry) => new URL(entry.name).pathname).filter((path) => path.startsWith('/fonts/'))`);

  test("an em leans 11 degrees, with the font's own slant", async () => {
    await desk.open("/typography");
    assert.ok(Math.abs(leanOf(await pictureOf(stem("")))) < 0.5, "upright text leans");
    const lean = leanOf(await pictureOf(stem("<em>", "</em>")));
    // A slant the browser fakes is 14 degrees, and the two together are 24.
    assert.ok(Math.abs(lean - 11) < 1, `an em leans ${lean.toFixed(1)} degrees`);
    // The measure can tell them apart: with the theme's rules undone on one element, the faked slant shows.
    const faked = leanOf(await pictureOf(stem('<span style="font-style:italic;font-synthesis-style:auto;font-variation-settings:normal">', "</span>")));
    assert.ok(faked > 13 && faked < 16, `a faked slant measures ${faked.toFixed(1)} degrees`);
  });

  test("emphasis that is also semibold keeps its weight, and the italic utility slants the same", async () => {
    await desk.open("/typography");
    const plain = await pictureOf(stem('<span class="italic">', "</span>"));
    const heavy = await pictureOf(stem('<span class="italic font-semibold">', "</span>"));
    assert.ok(Math.abs(leanOf(plain) - 11) < 1, `italic leans ${leanOf(plain).toFixed(1)} degrees`);
    assert.ok(Math.abs(leanOf(heavy) - 11) < 1.5, `semibold italic leans ${leanOf(heavy).toFixed(1)} degrees`);
    assert.ok(inkOf(heavy) > inkOf(plain) * 1.15, "semibold italic is no heavier than italic");
  });

  test("text set italic by an inline style, as a highlighter writes it, takes the font's slant", async () => {
    await desk.open("/typography");
    // Both spellings: as a highlighter writes the attribute, and as a script that sets the style leaves it.
    for (const style of ["color:#fff;font-style:italic", "font-style: italic;"]) {
      const lean = leanOf(await pictureOf(stem(`<pre><code><span style="${style}">`, "</span></code></pre>")));
      assert.ok(Math.abs(lean - 11) < 1, `style="${style}" leans ${lean.toFixed(1)} degrees`);
    }
  });

  test("emphasis set wide keeps its width, and its slant", async () => {
    await desk.open("/typography");
    // Monaspace's width runs from 100 to 125. The slant is set by an axis too, and setting one must not undo the other.
    const widths = await desk.run(`(() => {
      const measure = (markup) => { const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;white-space:nowrap;font-size:40px'; host.innerHTML = markup; document.body.append(host); const width = host.querySelector('[data-measure]').getBoundingClientRect().width; host.remove(); return width; };
      return [measure('<span data-measure>0000000000</span>'), measure('<em data-measure>0000000000</em>'), measure('<em data-measure style="font-stretch:125%">0000000000</em>')];
    })()`);
    assert.ok(Math.abs(widths[1] - widths[0]) < 0.5, `ten characters are ${widths[0]}px upright and ${widths[1]}px in an em`);
    assert.ok(Math.abs(widths[2] / widths[1] - 1.25) < 0.01, `set wide, an em is ${(widths[2] / widths[1]).toFixed(3)} times its width, not 1.25`);
    const lean = leanOf(await pictureOf(stem('<em style="font-stretch:125%">', "</em>")));
    assert.ok(Math.abs(lean - 11) < 1, `a wide em leans ${lean.toFixed(1)} degrees`);
  });

  test("not-italic inside an em stands upright", async () => {
    await desk.open("/typography");
    const lean = leanOf(await pictureOf(stem('<em><span class="not-italic">', "</span></em>")));
    assert.ok(Math.abs(lean) < 0.5, `it leans ${lean.toFixed(1)} degrees`);
  });

  test("the page's own emphasis takes the slant, and nothing is leaned over by the browser", async () => {
    await desk.open("/typography");
    const [slant, synthesis] = await desk.run(`(() => { const em = document.querySelector('[data-specimen-of="italics"] em'); const style = getComputedStyle(em); return [style.fontVariationSettings, style.fontSynthesisStyle]; })()`);
    assert.equal(slant, '"slnt" -11');
    assert.equal(synthesis, "none");
  });

  test("the fitted stand-in is as wide and as tall as Monaspace", { skip: hasMenlo ? false : "this machine has no Menlo to fit" }, async () => {
    await desk.open("/typography");
    const text = "The quick brown fox jumps over the lazy dog, 0123456789, and back again to home.";
    const [real, fitted, plain, stack] = await desk.run(`(() => {
      const measure = (family) => { const span = document.createElement('span'); span.style.cssText = 'position:fixed;left:0;top:0;white-space:nowrap;font-size:14px;font-family:' + family; span.textContent = ${JSON.stringify(text)}; document.body.append(span); const box = span.getBoundingClientRect(); span.remove(); return [box.width, box.height]; };
      return [measure('"MonaspaceNeonVariable"'), measure('"Monaspace Fallback Menlo"'), measure('Menlo'), getComputedStyle(document.documentElement).getPropertyValue('--font-fallback').trim()];
    })()`);
    assert.equal(text.length, 80);
    // The stand-in is measured by its own name: a variable that held nothing would leave the span in the page's font,
    // which is Monaspace, and the widths would agree for the wrong reason. The variable is checked on its own.
    assert.match(stack, /^"Monaspace Fallback Menlo", /, "the stand-ins are not what a font stack ends in");
    assert.match(stack, /, monospace$/);
    assert.ok(Math.abs(real[0] - fitted[0]) < 0.5, `Monaspace is ${real[0]}px wide and the stand-in ${fitted[0]}px`);
    assert.ok(Math.abs(real[1] - fitted[1]) < 0.5, `Monaspace is ${real[1]}px tall and the stand-in ${fitted[1]}px`);
    // Unfitted, the same font is 3% narrower: the difference the fitting is there to remove.
    assert.ok(real[0] - plain[0] > 10, "Menlo is already as wide as Monaspace, so this proves nothing");
  });

  test("nothing on a page moves when Monaspace arrives", { skip: hasMenlo ? false : "this machine has no Menlo to fit" }, async () => {
    // Every piece of text, with where it is and how big. A font of another width moves or resizes some of them.
    const places = `JSON.stringify([...document.querySelectorAll('[data-header] *, main h1, main h2, main h3, main p, main li, main a, main button, main code, main th, main td, main dt, main dd, main label, main span')].map((element) => { const box = element.getBoundingClientRect(); return [element.tagName.toLowerCase() + (element.className && typeof element.className === 'string' ? '.' + element.className.split(' ')[0] : ''), box.x, box.y, box.width, box.height]; }))`;
    const monaspace = `[...document.fonts].filter((face) => face.family.includes('Monaspace') && face.family.includes('Variable') && face.status === 'loaded').length`;
    await desk.send("Network.setCacheDisabled", { cacheDisabled: true });
    try {
      for (const [route, width] of [["/buttons", 1280], ["/buttons", 390], ["/start", 1280]]) {
        await desk.open(route, { width });
        await desk.run("document.fonts.ready");
        assert.ok((await desk.run(monaspace)) > 0, "Monaspace did not load, so this proves nothing");
        const loaded = JSON.parse(await desk.run(places));
        // The same page with every font file refused: what a visitor sees until Monaspace arrives.
        await desk.open(route, { width, block: ["*/fonts/*"] });
        await desk.run("document.fonts.ready");
        assert.equal(await desk.run(monaspace), 0, "Monaspace loaded all the same");
        const held = JSON.parse(await desk.run(places));
        assert.equal(held.length, loaded.length, `${route} at ${width} has other elements without Monaspace`);
        // Chrome cuts the stand-in's resized font size to a hundredth of a pixel (12.3576px becomes 12.35), so a line
        // is up to a thousandth shorter: a code line 2,470px long ends 1.6px early. A font that is not fitted is 30
        // times further out than that allows.
        const allowed = (place) => 0.6 + 0.001 * (Math.abs(place[1]) + place[3]);
        const moved = held.map((place, i) => [place, loaded[i]]).filter(([now, then]) => now.slice(1).some((value, j) => Math.abs(value - then[j + 1]) > allowed(then)));
        assert.deepEqual(moved.slice(0, 4), [], `${route} at ${width}: ${moved.length} of ${held.length} pieces of text are elsewhere, or another size, without Monaspace`);
      }
    } finally {
      await desk.send("Network.setCacheDisabled", { cacheDisabled: false });
    }
  });

  test("a page of Latin text and a key sign fetches no extended file", async () => {
    // The Command sign is drawn on a Mac: elsewhere the header says Ctrl, which is Latin text.
    await desk.open("/colors", { boot: "Object.defineProperty(Navigator.prototype, 'platform', { configurable: true, get: () => 'MacIntel' });" });
    await desk.run("document.fonts.ready");
    assert.ok(await desk.run(`document.querySelector('[data-header]').textContent.includes('\\u2318')`), "the header shows no key sign, so this proves nothing");
    const fetched = await fontsFetched();
    assert.ok(fetched.length >= 2, "no fonts were fetched at all");
    assert.deepEqual(fetched.filter((path) => path.includes("/extended/")), []);
  });

  test("the Characters specimen fetches the extended file of its own family, and no other", async () => {
    await desk.open("/typography");
    await desk.until(`performance.getEntriesByType('resource').some((entry) => entry.name.includes('/fonts/extended/'))`);
    await desk.run("document.fonts.ready");
    assert.deepEqual((await fontsFetched()).filter((path) => path.includes("/extended/")), ["/fonts/extended/MonaspaceNeonVariable.woff2"]);
  });

  test("an emoji keeps its color, and a letter has none", async () => {
    await desk.open("/typography");
    const probe = (text) => pictureOf(`<span data-probe style="display:inline-block;padding:0 40px">${text}</span>`);
    assert.equal(isColored(await probe("H")), false);
    assert.equal(isColored(await probe("⭐")), true, "the star is drawn in one color");
    assert.equal(isColored(await probe("\u{1F512}")), true, "the padlock is drawn in one color");
  });

  test("an emoji written with its selector keeps its color and fetches no extended file", async () => {
    await desk.open("/colors");
    await desk.run("document.fonts.ready");
    // The warning sign, the information sign and the recycling sign are text until U+FE0F follows them, which is how an
    // emoji keyboard and a chat answer write them. The extended files hold all three. (The checked box and the heavy
    // check mark are no use here: Apple's emoji for them are grey.)
    for (const base of ["\u26A0", "\u2139", "\u267B"]) {
      assert.equal(isColored(await pictureOf(`<span data-probe style="display:inline-block;padding:0 40px">${base}\uFE0F</span>`)), true, `U+${base.codePointAt(0).toString(16)} with its selector is drawn in one color`);
    }
    assert.deepEqual((await fontsFetched()).filter((path) => path.includes("/extended/")), [], "the page fetched a file it shows nothing from");
  });

  test("set classes add up down the tree, and font-ligatures-none clears them", async () => {
    await desk.open("/typography");
    const [child, both, none] = await desk.run(`(() => {
      const parent = document.createElement('div'); parent.className = 'font-ss01';
      const child = document.createElement('span'); child.className = 'font-ss03';
      const both = document.createElement('span'); both.className = 'font-ss02 font-ss09';
      const none = document.createElement('span'); none.className = 'font-ligatures-none';
      parent.append(child, both, none); document.body.append(parent);
      const read = (element) => getComputedStyle(element).fontFeatureSettings;
      const out = [read(child), read(both), read(none)];
      parent.remove();
      return out;
    })()`);
    assert.deepEqual(on(child), ["ss01", "ss03"]);
    assert.deepEqual(on(both), ["ss01", "ss02", "ss09"]);
    assert.deepEqual(on(none), []);
  });

  test("code takes the joined symbols of the block it is in", async () => {
    await desk.open("/typography");
    // Tailwind's reset sets the property on code, kbd, samp and pre, so nothing reached them from above.
    const [inBlock, inAll, alone, off] = await desk.run(`(() => {
      const make = (tag, className, inside) => { const element = document.createElement(tag); element.className = className; if (inside) element.append(inside); return element; };
      const code = make('code', ''), kbd = make('kbd', ''), plain = make('code', ''), samp = make('samp', '');
      const parts = [make('pre', 'font-ss01', code), make('div', 'font-ligatures', make('pre', '', kbd)), plain, make('div', 'font-ligatures', make('pre', 'font-ligatures-none', samp))];
      document.body.append(...parts);
      const out = [code, kbd, plain, samp].map((element) => getComputedStyle(element).fontFeatureSettings);
      for (const part of parts) part.remove();
      return out;
    })()`);
    assert.deepEqual(on(inBlock), ["ss01"]);
    assert.deepEqual(on(inAll), SETS);
    assert.deepEqual(on(alone), []);
    assert.deepEqual(on(off), []);
  });

  test("the guide's own code block draws its symbols joined", async () => {
    await desk.open("/typography");
    const block = (className) => pictureOf(`<pre class="${className}" style="font-size:80px"><code data-probe style="display:inline-block">a !== b => c</code></pre>`);
    const joined = differenceOf(await block("code-block font-ligatures"), await block("code-block"));
    assert.ok(joined > 500, `the joined block differs from the plain one in ${joined} pixels`);
  });

  test("code inside an em leans with it, and stands up again under not-italic", async () => {
    await desk.open("/typography");
    for (const tag of ["code", "kbd"]) {
      const lean = leanOf(await pictureOf(stem(`<em><${tag}>`, `</${tag}></em>`)));
      assert.ok(Math.abs(lean - 11) < 1, `${tag} in an em leans ${lean.toFixed(1)} degrees`);
    }
    const upright = leanOf(await pictureOf(stem('<em><code class="not-italic">', "</code></em>")));
    assert.ok(Math.abs(upright) < 0.5, `not-italic code in an em leans ${upright.toFixed(1)} degrees`);
  });

  test("a switch turns its set on in the samples above it, and off again", async () => {
    await desk.open("/typography");
    const sample = `getComputedStyle(document.querySelector('[data-type-sets] [data-specimen]')).fontFeatureSettings`;
    const pressed = (set) => desk.run(`document.querySelector('[data-type-set="${set}"]').getAttribute('aria-pressed')`);
    assert.deepEqual(Object.values(featuresIn(await desk.run(sample))).filter(Boolean), []);
    await desk.click('[data-type-set="ss03"]');
    assert.equal(await pressed("ss03"), "true");
    assert.deepEqual(Object.entries(featuresIn(await desk.run(sample))).filter(([, value]) => value).map(([tag]) => tag), ["ss03"]);
    for (const set of SETS.filter((name) => name !== "ss03")) assert.equal(await pressed(set), "false");
    await desk.click('[data-type-set="ss03"]');
    assert.equal(await pressed("ss03"), "false");
    assert.deepEqual(Object.values(featuresIn(await desk.run(sample))).filter(Boolean), []);
  });
});
