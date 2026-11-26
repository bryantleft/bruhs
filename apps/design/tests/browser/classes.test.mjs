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

describe("the form classes, in a browser", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
    await desk.open("/forms");
  });
  after(() => desk?.close());

  /** Puts markup in the page, reads from it with an expression that is given the host as \`host\`, and takes it out. */
  const inPage = (markup, expression) =>
    desk
      .run(`(async () => {
        const host = document.createElement("div");
        host.style.width = "320px";
        host.innerHTML = ${JSON.stringify(markup)};
        document.querySelector("[data-page-main]").append(host);
        const out = await (${expression});
        host.remove();
        return JSON.stringify(out);
      })()`)
      .then(JSON.parse);

  test("a checkbox shows its mark only when it is checked, and a utility beside the class sizes it", async () => {
    const got = await inPage(
      `<input type="checkbox" class="checkbox transition-none" /><input type="checkbox" class="checkbox transition-none" checked /><input type="checkbox" class="checkbox size-5" />`,
      `[...host.querySelectorAll("input")].map((box) => [getComputedStyle(box, "::before").opacity, getComputedStyle(box).width, getComputedStyle(box).appearance])`,
    );
    assert.deepEqual(got.map(([opacity]) => opacity), ["0", "1", "0"]);
    assert.deepEqual(got.map(([, width]) => width), ["16px", "16px", "20px"]);
    assert.deepEqual(got.map(([, , appearance]) => appearance), ["none", "none", "none"]);
  });

  test("a checked checkbox draws the theme's check, and a partly chosen one a bar", async () => {
    const [check, bar] = await inPage(
      `<input type="checkbox" class="checkbox" checked /><input type="checkbox" class="checkbox" id="some" />`,
      `(() => { host.querySelector("#some").indeterminate = true; return [...host.querySelectorAll("input")].map((box) => getComputedStyle(box, "::before").maskImage); })()`,
    );
    assert.match(check, /^url\("data:image\/svg\+xml/);
    assert.match(bar, /^linear-gradient/);
  });

  test("pressing a choice's words checks its control", async () => {
    await desk.run(`(() => { const host = document.createElement("div"); host.id = "choice-probe"; host.innerHTML = '<label class="choice"><input type="checkbox" class="checkbox" name="probe" /><span>When a scan finishes</span></label>'; document.querySelector("[data-page-main]").prepend(host); })()`);
    try {
      await desk.click("#choice-probe .choice span");
      assert.equal(await desk.run(`document.querySelector("#choice-probe input").checked`), true);
    } finally {
      await desk.run(`document.getElementById("choice-probe")?.remove()`);
    }
  });

  test("a toggle's knob moves 16px when it is on, and takes the color of a primary button's label", async () => {
    const [off, on] = await inPage(
      `<input type="checkbox" role="switch" class="toggle transition-none" /><input type="checkbox" role="switch" class="toggle transition-none" checked /><button type="button" class="btn btn-primary">a</button>`,
      `[...host.querySelectorAll("input")].map((toggle) => [getComputedStyle(toggle, "::before").translate, getComputedStyle(toggle, "::before").backgroundColor]).concat([[getComputedStyle(host.querySelector("button")).color]])`,
    ).then((rows) => [rows[0], [...rows[1], rows[2][0]]]);
    assert.equal(off[0], "none");
    assert.equal(on[0], "16px");
    assert.equal(on[1], on[2], "the knob is not the color of a primary button's label");
    assert.notEqual(off[1], on[1]);
  });

  test("a select fills its box with w-full, and shows focus, an invalid value and a disabled control on its wrapper", async () => {
    const got = await inPage(
      `<span class="select w-full"><select><option>Lychee</option></select></span><span class="select"><select aria-invalid="true"><option>Lychee</option></select></span><span class="select"><select disabled><option>Lychee</option></select></span><span class="select" id="focused"><select><option>Lychee</option></select></span>`,
      `(async () => {
        const wrappers = [...host.querySelectorAll(".select")];
        const style = (item, pseudo) => getComputedStyle(item, pseudo);
        wrappers[3].querySelector("select").focus({ focusVisible: true });
        return {
          widths: [wrappers[0].getBoundingClientRect().width, host.getBoundingClientRect().width],
          edges: [style(wrappers[0]).boxShadow, style(wrappers[1]).boxShadow],
          opacity: [style(wrappers[0]).opacity, style(wrappers[2]).opacity],
          outline: [style(wrappers[0]).outlineStyle, style(wrappers[3]).outlineStyle, style(wrappers[3]).outlineWidth, style(wrappers[3].querySelector("select")).outlineStyle],
          caret: style(wrappers[0], "::after").maskImage.slice(0, 24),
        };
      })()`,
    );
    assert.equal(got.widths[0], got.widths[1]);
    assert.notEqual(got.edges[0], got.edges[1], "an invalid select has the plain edge");
    assert.deepEqual(got.opacity, ["1", "0.6"]);
    assert.deepEqual(got.outline, ["none", "solid", "2px", "none"]);
    assert.equal(got.caret, 'url("data:image/svg+xml,');
  });

  test("a checkbox's mark and a radio's dot follow the size a utility gives the box", async () => {
    const got = await inPage(
      `<input type="checkbox" class="checkbox" checked /><input type="checkbox" class="checkbox size-5" checked /><input type="radio" class="radio" checked /><input type="radio" class="radio size-5" checked />`,
      `[...host.querySelectorAll("input")].map((box) => [getComputedStyle(box, "::before").width, getComputedStyle(box, "::before").height])`,
    );
    // The check sits a sixteenth in from each edge, so its tip clears the box's corner.
    assert.deepEqual(got, [["14px", "14px"], ["17.5px", "17.5px"], ["6px", "6px"], ["7.5px", "7.5px"]]);
  });

  test("the bar of a partly chosen checkbox is half the box wide and 2px tall, on whole pixels", async () => {
    const got = await inPage(
      `<input type="checkbox" class="checkbox" id="some" />`,
      `(() => { const box = host.querySelector("#some"); box.indeterminate = true; const mark = getComputedStyle(box, "::before"); return [mark.width, mark.height, mark.maskSize]; })()`,
    );
    assert.deepEqual(got, ["16px", "16px", "50% 2px"]);
  });

  test("a select is as tall as a field, and the two small sizes are as tall as a small button", async () => {
    const got = await inPage(
      `<input class="input" /><span class="select"><select><option>Lychee</option></select></span><input class="input input-sm" /><span class="select select-sm"><select><option>Lychee</option></select></span><button type="button" class="btn btn-soft btn-sm">Apply</button>`,
      `[...host.children].map((item) => item.getBoundingClientRect().height)`,
    );
    assert.equal(got[1], got[0], "a select and a field differ in height");
    assert.deepEqual(got.slice(2), [30, 30, 30]);
  });

  test("in a field a select fills the width, and a choice is only as wide as its words", async () => {
    const got = await inPage(
      `<div class="field"><span class="select"><select><option>Lychee</option></select></span></div><fieldset class="field"><legend>Tell me</legend><label class="choice"><input type="checkbox" class="checkbox" /><span>Yes</span></label></fieldset>`,
      `[host.querySelector(".select"), host.querySelector(".choice")].map((item) => item.getBoundingClientRect().width)`,
    );
    assert.equal(got[0], 320);
    assert.ok(got[1] < 80, `a short choice is ${got[1]}px wide`);
  });

  test("a long option does not hold a select wider than the box it was told to fill", async () => {
    const got = await inPage(
      `<span class="select w-full"><select><option>${"A very long name of a fruit ".repeat(6)}</option></select></span>`,
      `[host.querySelector(".select").getBoundingClientRect().width, host.querySelector("select").getBoundingClientRect().width, host.scrollWidth]`,
    );
    assert.deepEqual(got, [320, 320, 320]);
  });

  test("a fieldset that is a field narrows with its box, where a fieldset alone is as wide as the widest thing in it", async () => {
    // Something that scrolls sideways, such as a wide row of choices, is 400px wide here. Alone, a fieldset would be too.
    const got = await inPage(
      `<div style="width:120px"><fieldset class="field"><legend>Tell me</legend><div style="overflow-x:auto"><div style="width:400px;height:8px"></div></div></fieldset></div>`,
      `[host.querySelector("fieldset").getBoundingClientRect().width, host.querySelector("fieldset > div").clientWidth, host.querySelector("fieldset > div").scrollWidth]`,
    );
    assert.deepEqual(got, [120, 120, 400]);
  });

  test("a choice's control sits on the middle of the first line of its words", async () => {
    const got = await inPage(
      `<label class="choice"><input type="checkbox" class="checkbox" /><span>One<br />Two</span></label><label class="choice"><input type="checkbox" role="switch" class="toggle" /><span>One<br />Two</span></label>`,
      `[...host.querySelectorAll(".choice")].map((row) => { const control = row.querySelector("input").getBoundingClientRect(); const words = row.querySelector("span").getBoundingClientRect(); return [control.top + control.height / 2 - words.top, words.height]; })`,
    );
    // Two lines of 21px. The middle of the first is 10.5px down.
    for (const [middle, height] of got) assert.deepEqual([middle, height], [10.5, 42]);
  });

  test("with reduced motion a toggle's knob and a checkbox's mark fade, and neither moves", async () => {
    const read = () =>
      inPage(
        `<input type="checkbox" class="checkbox" /><input type="checkbox" role="switch" class="toggle" />`,
        `[...host.querySelectorAll("input")].map((box) => getComputedStyle(box, "::before").transitionProperty)`,
      );
    assert.deepEqual(await read(), ["opacity, scale", "translate, background-color"]);
    await desk.send("Emulation.setEmulatedMedia", { media: "", features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    try {
      assert.deepEqual(await read(), ["opacity", "background-color"]);
    } finally {
      await desk.send("Emulation.setEmulatedMedia", { media: "", features: [] });
    }
  });

  test("a field's plain label and a fieldset's legend are set as labels", async () => {
    const got = await inPage(
      `<div class="field"><label for="probe-email">Email</label><input id="probe-email" class="input" /><p class="field-help">Help</p><p class="field-error">Error</p></div><fieldset class="field"><legend>Tell me</legend></fieldset><span class="text-label">a</span><span class="text-status-critical">b</span>`,
      `(() => { const style = (selector) => getComputedStyle(host.querySelector(selector)); return { label: [style("label").fontFamily, style("label").fontSize, style("label").fontWeight], legend: [style("legend").fontFamily, style("legend").fontSize, style("legend").fontWeight], role: [style(".text-label").fontFamily, style(".text-label").fontSize, style(".text-label").fontWeight], error: [style(".field-error").color, style(".text-status-critical").color], gap: style(".field").rowGap }; })()`,
    );
    assert.deepEqual(got.label, got.role);
    assert.deepEqual(got.legend, got.role);
    assert.equal(got.error[0], got.error[1]);
    assert.equal(got.gap, "8px");
  });
});

describe("a menu's rows, in a browser", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  const ROWS = [
    ["plain", `<button type="button" class="menu-item transition-none" id="row-plain">Rename</button>`],
    ["highlighted", `<button type="button" class="menu-item transition-none" data-highlighted>Duplicate</button>`],
    ["checked", `<button type="button" class="menu-item transition-none" role="menuitemradio" aria-checked="true" id="row-checked">Hex</button>`],
    ["selected", `<button type="button" class="menu-item transition-none" aria-selected="true">Coconut</button>`],
    ["pressed", `<button type="button" class="menu-item transition-none" aria-pressed="true">Map</button>`],
    ["current", `<a href="#" class="menu-item transition-none" aria-current="page">Colors</a>`],
    ["marked", `<button type="button" class="menu-item transition-none" data-selected>Photos</button>`],
    ["saidFalse", `<button type="button" class="menu-item transition-none" data-selected="false" aria-selected="false" aria-current="false">Movies</button>`],
    ["off", `<button type="button" class="menu-item transition-none" disabled id="row-off">Share</button>`],
    ["danger", `<button type="button" class="menu-item menu-item-danger transition-none" data-highlighted>Empty Trash</button>`],
    ["dangerChosen", `<button type="button" class="menu-item menu-item-danger transition-none" aria-selected="true">Delete chat</button>`],
  ];
  before(async () => {
    desk = await launch();
    await desk.open("/overlays");
    await desk.run(`(() => { const host = document.createElement("div"); host.id = "rows-probe"; host.className = "popover static w-64"; host.setAttribute("role", "menu"); host.innerHTML = ${JSON.stringify(ROWS.map(([, markup]) => markup).join("") + `<span class="aria-selected:bg-selection" aria-selected="true" id="tint"></span>`)}; document.querySelector("[data-page-main]").prepend(host); })()`);
  });
  after(() => desk?.close());

  const fills = async () => {
    const got = JSON.parse(await desk.run(`JSON.stringify([...document.querySelectorAll("#rows-probe > .menu-item")].map((row) => [getComputedStyle(row).backgroundColor, getComputedStyle(row).opacity]).concat([[getComputedStyle(document.getElementById("tint")).backgroundColor]]))`));
    return { ...Object.fromEntries(ROWS.map(([name], index) => [name, got[index][0]])), tint: got.at(-1)[0], offOpacity: got[ROWS.findIndex(([name]) => name === "off")][1] };
  };
  const moveTo = async (selector) => {
    const at = await desk.run(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    await desk.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at });
    await desk.sleep(80);
  };

  test("the row that is the choice made takes the selection tint, by any of its five marks", async () => {
    const fill = await fills();
    for (const name of ["checked", "selected", "pressed", "current", "marked"]) assert.equal(fill[name], fill.tint, `${name} is ${fill[name]}`);
  });

  test("the row the arrow keys are on takes the plain fill, which is not the tint", async () => {
    const fill = await fills();
    assert.notEqual(fill.highlighted, fill.tint);
    assert.notEqual(fill.highlighted, fill.plain);
  });

  test("a row whose attributes say false is not chosen", async () => {
    const fill = await fills();
    assert.equal(fill.saidFalse, fill.plain);
  });

  test("a destructive row keeps the danger fill when it is chosen", async () => {
    const fill = await fills();
    assert.equal(fill.dangerChosen, fill.danger);
    assert.notEqual(fill.dangerChosen, fill.tint);
  });

  test("under the pointer a plain row takes the plain fill, and the chosen row keeps its tint", async () => {
    await moveTo("#row-plain");
    const over = await fills();
    assert.equal(over.plain, over.highlighted);
    await moveTo("#row-checked");
    assert.equal((await fills()).checked, over.tint);
  });

  test("a row that is a disabled button looks disabled, and takes no fill under the pointer", async () => {
    await moveTo("#row-off");
    const fill = await fills();
    assert.equal(fill.offOpacity, "0.5");
    assert.equal(fill.off, "rgba(0, 0, 0, 0)");
  });
});
