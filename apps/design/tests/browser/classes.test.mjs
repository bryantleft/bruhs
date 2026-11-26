// What only a browser can show of the component classes: that a badge's words read on its own fill, that a utility
// beside a class wins, and what a class does to the element it sits on. Run with: pnpm run build && pnpm run test:browser
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { findChrome, launch } from "./drive.mjs";

const skip = findChrome() ? false : "no Chrome on this machine: set CHROME_PATH to run the browser tests";

/** WCAG's contrast between two colors given as [r, g, b] in 0 to 255. */
function contrast(a, b) {
  const light = ([r, g, b]) => {
    const linear = (channel) => (channel / 255 <= 0.03928 ? channel / 255 / 12.92 : ((channel / 255 + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  };
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe("badge and link, in a browser", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
  });
  after(() => desk?.close());

  /**
   * Puts markup in the page, inside an island of a theme when one is named, and reads from it with an expression
   * that is given the host as \`host\` and \`painted(color, over)\`: a color as the pixel it paints over another.
   */
  const inPage = (markup, expression, theme) =>
    desk
      .run(`(() => {
        const host = document.createElement("div");
        ${theme ? `host.dataset.theme = ${JSON.stringify(theme)}; host.className = "bg-canvas";` : ""}
        host.innerHTML = ${JSON.stringify(markup)};
        document.querySelector("[data-page-main]").append(host);
        const painted = (...colors) => {
          const context = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
          for (const color of colors) { context.fillStyle = color; context.fillRect(0, 0, 1, 1); }
          return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
        };
        const out = (${expression});
        host.remove();
        return JSON.stringify(out);
      })()`)
      .then(JSON.parse);

  test("a soft badge's words read on its own fill, in dark and in a light island, in every tone", async () => {
    await desk.open("/badges");
    for (const theme of [undefined, "light"]) {
      for (const tone of ["", "tone-lychee", "tone-persimmon", "tone-durian", "tone-pandan", "tone-blueberry", "tone-mangosteen", "tone-dragonfruit"]) {
        const [fill, words] = await inPage(
          `<span class="badge ${tone}">Live</span>`,
          `(() => { const badge = host.querySelector(".badge"); const canvas = getComputedStyle(${theme ? "host" : "document.body"}).backgroundColor; const style = getComputedStyle(badge); const fill = painted(canvas, style.backgroundColor); return [fill, painted("rgb(" + fill.join(",") + ")", style.color)]; })()`,
          theme,
        );
        assert.ok(contrast(fill, words) >= 4.5, `${tone || "neutral"} in ${theme ?? "dark"}: ${contrast(fill, words).toFixed(2)}:1`);
      }
    }
  });

  test("a utility beside a class wins over it", async () => {
    await desk.open("/badges");
    const radius = await inPage(`<span class="badge">a</span><span class="badge rounded-orb">b</span>`, `[...host.querySelectorAll(".badge")].map((badge) => getComputedStyle(badge).borderTopLeftRadius)`);
    assert.equal(radius[0], "8px");
    assert.notEqual(radius[1], "8px");
    await desk.open("/navigation");
    const line = await inPage(`<a href="#link" class="link">a</a><a href="#link" class="link no-underline">b</a>`, `[...host.querySelectorAll("a")].map((link) => getComputedStyle(link).textDecorationLine)`);
    assert.deepEqual(line, ["underline", "none"]);
  });

  test("a badge with an icon takes pl-1 or pr-1 beside it, and no padding changes by itself", async () => {
    await desk.open("/badges");
    const padding = await inPage(
      `<span class="badge pl-1"><span class="icon-pulse size-3.5"></span>Live</span><span class="badge pr-1">Beta<span class="icon-x size-3.5"></span></span><span class="badge"><span class="icon-pulse size-3.5"></span>Bare</span><span class="badge">Plain</span>`,
      `[...host.querySelectorAll(".badge")].map((badge) => [getComputedStyle(badge).paddingLeft, getComputedStyle(badge).paddingRight, getComputedStyle(badge).paddingTop])`,
    );
    assert.deepEqual(padding, [["4px", "8px", "4px"], ["8px", "4px", "4px"], ["8px", "8px", "4px"], ["8px", "8px", "4px"]]);
  });

  test("a link takes a tone's ink, and a quiet one the color of the words around it", async () => {
    await desk.open("/navigation");
    const colors = await inPage(
      `<p class="text-fg-secondary"><a href="#link" class="link">a</a><a href="#link" class="link link-quiet">b</a><a href="#link" class="link tone-pandan">c</a><span class="text-accent">d</span><span class="tone-pandan"><span style="color: var(--tone-ink)">e</span></span></p>`,
      `[...host.querySelectorAll("a, span[class='text-accent'], span[style]")].map((item) => getComputedStyle(item).color).concat(getComputedStyle(host.querySelector("p")).color)`,
    );
    const [plain, quiet, toned, accent, ink, around] = colors;
    assert.equal(plain, accent);
    assert.equal(quiet, around);
    assert.equal(toned, ink);
    assert.notEqual(toned, plain);
  });
});
