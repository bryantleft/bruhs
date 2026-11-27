// What a finger meets. Every control of the theme, as the Appearance page's first specimen draws it, is measured with
// a coarse pointer and without one: how tall the place a press reaches it through is, whether a press on the control
// itself lands on it, and that nothing grows for a mouse. Run with: pnpm run build && pnpm run test:browser
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { pages } from "../../src/site/pages.ts";
import { findChrome, launch } from "./drive.mjs";

const skip = findChrome() ? false : "no Chrome on this machine: set CHROME_PATH to run the browser tests";

/**
 * In the page: each control of the first specimen, as its kind, its words, its own box, the box a press reaches it
 * through, and whether a press on the middle of its own box and of each of its edges lands on it.
 *
 * A control's target is its own box and its ::after, which is how a button takes room it does not draw. A checkbox,
 * a radio or a toggle inside a choice is reached through the row. A press lands on a control when it meets the
 * control, something inside it, or the label around it.
 */
const KINDS = [".btn", ".menu-item", ".segmented-item", ".input", ".select", ".checkbox", ".radio", ".toggle", ".choice", ".tab", ".disclosure > summary", ".breadcrumb a", "table.table th > button"];
/** The kinds that are rows in a stack: under a finger each is itself 44px tall. */
const ROWS = [".menu-item", ".segmented-item", ".choice", ".tab", ".disclosure > summary", ".breadcrumb a"];

const measure = (within) => `(async () => {
  const sink = ${within};
  const kinds = ${JSON.stringify(KINDS)};
  const part = (value, size) => (value.endsWith("%") ? (parseFloat(value) / 100) * size : parseFloat(value));
  const targetOf = (control) => {
    const row = control.matches(".checkbox, .radio, .toggle") ? control.closest("label.choice") : null;
    const box = (row ?? control).getBoundingClientRect();
    const out = { top: box.top, bottom: box.bottom, left: box.left, right: box.right, room: false };
    // Room is a part placed over the control that draws nothing. A heading's button keeps its arrow in ::after, so
    // its room is its ::before.
    const extra = [getComputedStyle(control, "::after"), getComputedStyle(control, "::before")].find((part) => part.content !== "none" && part.position === "absolute") ?? getComputedStyle(control, "::after");
    if (!row && extra.content !== "none" && extra.position === "absolute") {
      const [width, height] = [parseFloat(extra.width), parseFloat(extra.height)];
      const [dx = "0", dy = "0"] = extra.translate === "none" ? [] : extra.translate.split(" ");
      const x = box.left + control.clientLeft + parseFloat(extra.left) + part(dx, width);
      const y = box.top + control.clientTop + parseFloat(extra.top) + part(dy, height);
      // Room is what reaches past the control's own box. A mark drawn inside it, as a chosen tab's is, is none.
      const room = y < box.top - 0.5 || y + height > box.bottom + 0.5 || x < box.left - 0.5 || x + width > box.right + 0.5;
      Object.assign(out, { top: Math.min(out.top, y), bottom: Math.max(out.bottom, y + height), left: Math.min(out.left, x), right: Math.max(out.right, x + width), room });
    }
    return out;
  };
  const found = [];
  for (const kind of kinds) {
    for (const control of sink.querySelectorAll(kind)) {
      // At once: the page scrolls smoothly, and a box measured on the way is not where a press would find it.
      control.scrollIntoView({ block: "center", behavior: "instant" });
      const own = control.getBoundingClientRect();
      const target = targetOf(control);
      const lands = (x, y) => {
        const hit = document.elementFromPoint(x, y);
        return Boolean(hit) && (hit === control || control.contains(hit) || Boolean(hit.closest("label")?.contains(control)));
      };
      // The middle, and the middle of each edge: a corner of the box is outside a rounded control.
      const [midX, midY] = [own.left + own.width / 2, own.top + own.height / 2];
      const points = [[midX, midY], [midX, own.top + 2], [midX, own.bottom - 2], [own.left + 2, midY], [own.right - 2, midY]];
      found.push({
        kind,
        words: (control.textContent.trim() || control.getAttribute("aria-label") || control.getAttribute("name") || control.getAttribute("placeholder") || "").replace(/\\s+/g, " ").slice(0, 32),
        width: Math.round(own.width * 100) / 100,
        height: Math.round(own.height * 100) / 100,
        reach: Math.round((target.bottom - target.top) * 100) / 100,
        reachWide: Math.round((target.right - target.left) * 100) / 100,
        lands: points.map(([x, y]) => lands(x, y)),
        // A part of the control that is placed over it, reaches past it and draws nothing: room for a finger.
        room: target.room,
        icon: control.matches(".btn-icon"),
        small: control.matches(".input-sm, .select-sm"),
        alone: control.matches(".checkbox, .radio, .toggle") && !control.closest("label.choice"),
        palette: Boolean(control.closest(".palette-list")),
      });
    }
  }
  return JSON.stringify(found);
})()`;
/** The Appearance page's first specimen: every class once. */
const MEASURE = measure(`document.querySelector("[data-page-main] fieldset.field").closest("[data-theme]")`);
/** A whole page, with the shell around it. What is not shown, such as a closed dialog's buttons, is left out. */
const MEASURE_PAGE = measure(`{ querySelectorAll: (kind) => [...document.querySelectorAll(kind)].filter((control) => control.checkVisibility({ visibilityProperty: true }) && control.getClientRects().length > 0) }`);

const named = (control) => `${control.kind} "${control.words}"`;
const of = (controls, kind) => controls.filter((control) => control.kind === kind);

for (const [what, size] of [
  ["a phone", { width: 390, height: 844 }],
  ["a tablet on its side", { width: 1180, height: 820 }],
]) {
  describe(`under a finger, on ${what}`, { skip }, () => {
    /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
    let phone;
    let controls = [];
    before(async () => {
      phone = await launch();
      await phone.open("/appearance", { ...size, touch: true });
      assert.equal(await phone.run(`matchMedia("(pointer: coarse)").matches`), true, "the pointer is not coarse");
      await phone.run("document.fonts.ready");
      controls = JSON.parse(await phone.run(MEASURE));
    });
    after(() => phone?.close());

    test("the specimen holds every kind of control", () => {
      for (const kind of KINDS) assert.ok(of(controls, kind).length >= 2, `${kind}: ${of(controls, kind).length}`);
    });

    test("every control is reached through a place at least 44px tall", () => {
      for (const control of controls) assert.ok(control.reach >= 43.99, `${named(control)} is reached through ${control.reach}px`);
    });

    test("a press on a control lands on that control, whatever sits beside it", () => {
      for (const control of controls) assert.deepEqual(control.lands, [true, true, true, true, true], `${named(control)}: a press on it lands elsewhere`);
    });

    test("a button keeps its look, and takes the room around it", () => {
      for (const control of of(controls, ".btn")) {
        assert.ok(control.height <= 37, `${named(control)} grew to ${control.height}px`);
        assert.equal(control.room, true, `${named(control)} takes no room around it`);
        // An icon button is 48px both ways.
        if (control.icon) assert.ok(control.reach >= 48 && control.reachWide >= 48, `${named(control)} is reached through ${control.reachWide} by ${control.reach}px`);
      }
    });

    test("the button in a table's heading keeps its look, and takes the room around it", () => {
      for (const control of of(controls, "table.table th > button")) {
        assert.ok(control.height <= 18.5, `${named(control)} grew to ${control.height}px`);
        assert.equal(control.room, true, `${named(control)} takes no room around it`);
        assert.ok(control.reach >= 43.99, `${named(control)} is reached through ${control.reach}px`);
      }
    });

    test("a field and a row in a stack are themselves 44px tall", () => {
      for (const kind of [".input", ".select", ...ROWS]) {
        for (const control of of(controls, kind)) assert.ok(control.height >= 43.99, `${named(control)} is ${control.height}px tall`);
      }
      for (const control of of(controls, ".segmented-item")) assert.ok(control.width >= 43.99, `${named(control)} is ${control.width}px wide`);
    });

    test("a checkbox and a radio are 20px, and a toggle 44 by 24", () => {
      for (const kind of [".checkbox", ".radio"]) for (const control of of(controls, kind)) assert.deepEqual([control.width, control.height], [20, 20], named(control));
      for (const control of of(controls, ".toggle")) assert.deepEqual([control.width, control.height], [44, 24], named(control));
    });

    test("a small field is set in type a phone does not zoom for", async () => {
      const sizes = JSON.parse(await phone.run(`JSON.stringify([...document.querySelector("[data-page-main] fieldset.field").closest("[data-theme]").querySelectorAll(".input-sm, .select-sm > select")].map((field) => getComputedStyle(field).fontSize))`));
      assert.deepEqual(sizes, ["16px", "16px"]);
    });

    test("a choice control takes no room around it, so a press on one box of a stack never lands on the next", async () => {
      // Bare boxes beside their labels, 29px from one to the next. Room around a 20px box would reach 12px past it.
      const got = JSON.parse(
        await phone.run(`(() => {
          const host = document.createElement("div");
          host.style.cssText = "display:flex;flex-direction:column;gap:8px;padding:24px 0";
          host.innerHTML = [1, 2, 3].map((n) => '<div style="display:flex;align-items:center;gap:8px;height:21px"><input type="checkbox" class="checkbox" id="stack-' + n + '" /><label for="stack-' + n + '">Row ' + n + '</label></div>').join("") + '<input type="checkbox" role="switch" class="toggle" aria-label="alone" />';
          document.querySelector("[data-page-main]").prepend(host);
          host.scrollIntoView({ block: "center", behavior: "instant" });
          const out = [...host.querySelectorAll("input")].map((control) => {
            const own = control.getBoundingClientRect();
            const [midX, midY] = [own.left + own.width / 2, own.top + own.height / 2];
            return { room: getComputedStyle(control, "::after").content !== "none", lands: [[midX, midY], [midX, own.top + 1], [midX, own.bottom - 1]].map(([x, y]) => document.elementFromPoint(x, y) === control) };
          });
          host.remove();
          return JSON.stringify(out);
        })()`),
      );
      for (const control of got) assert.deepEqual(control, { room: false, lands: [true, true, true] });
    });

    test("a choice with no words beside its box, as a table's row has, is still 44px tall", async () => {
      const tall = await phone.run(`(() => {
        const host = document.createElement("div");
        host.innerHTML = '<label class="choice"><input type="checkbox" class="checkbox" aria-label="Row" /></label><label class="choice"><input type="checkbox" role="switch" class="toggle" aria-label="Row" /></label>';
        document.querySelector("[data-page-main]").append(host);
        const out = [...host.querySelectorAll(".choice")].map((row) => row.getBoundingClientRect().height);
        host.remove();
        return JSON.stringify(out);
      })()`);
      for (const height of JSON.parse(tall)) assert.ok(height >= 43.99, `a choice with no words is ${height}px tall`);
    });

    test("a choice in a field is the whole row, so a press beside its words reaches it", async () => {
      const got = JSON.parse(
        await phone.run(`(() => {
          const host = document.createElement("div");
          host.style.width = "300px";
          host.innerHTML = '<fieldset class="field"><legend>Tell me</legend><label class="choice"><input type="checkbox" class="checkbox" /><span>Yes</span></label></fieldset>';
          document.querySelector("[data-page-main]").append(host);
          const out = [host.querySelector(".choice").getBoundingClientRect().width, host.getBoundingClientRect().width];
          host.remove();
          return JSON.stringify(out);
        })()`),
      );
      assert.equal(got[0], got[1]);
    });
  });
}

describe("under a mouse", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  let controls = [];
  before(async () => {
    // A browser of its own: one that has once emulated touch keeps a coarse pointer.
    desk = await launch();
    await desk.open("/appearance");
    assert.equal(await desk.run(`matchMedia("(pointer: fine)").matches`), true, "the pointer is not fine");
    await desk.run("document.fonts.ready");
    controls = JSON.parse(await desk.run(MEASURE));
  });
  after(() => desk?.close());

  test("nothing has grown: each control is the size it was", () => {
    for (const control of of(controls, ".btn")) assert.ok(control.height <= 37, `${named(control)} is ${control.height}px tall`);
    // A row of a menu is 33px, and a row of a command palette 40px.
    for (const control of of(controls, ".menu-item")) assert.equal(control.height, control.palette ? 40 : 33, named(control));
    assert.ok(of(controls, ".menu-item").some((control) => control.palette) && of(controls, ".menu-item").some((control) => !control.palette), "the specimen lacks one of the two kinds of row");
    for (const kind of [".checkbox", ".radio"]) for (const control of of(controls, kind)) assert.deepEqual([control.width, control.height], [16, 16], named(control));
    for (const control of of(controls, ".toggle")) assert.deepEqual([control.width, control.height], [36, 20], named(control));
    for (const kind of [".input", ".select"]) {
      for (const control of of(controls, kind)) assert.ok(Math.abs(control.height - (control.small ? 30 : 41.6)) < 0.1, `${named(control)} is ${control.height}px tall`);
    }
    for (const control of of(controls, ".choice")) assert.ok(control.height < 44, `${named(control)} is ${control.height}px tall`);
    for (const control of of(controls, ".segmented-item")) assert.ok(control.height < 44, `${named(control)} is ${control.height}px tall`);
    // A tab and a summary: 14px type at 1.5, with 10px above and below. A breadcrumb's link: the same type with 2px.
    for (const kind of [".tab", ".disclosure > summary"]) for (const control of of(controls, kind)) assert.equal(control.height, 41, named(control));
    for (const control of of(controls, ".breadcrumb a")) assert.equal(control.height, 25, named(control));
    // The button in a table's heading: 12px type at 1.5.
    for (const control of of(controls, "table.table th > button")) assert.equal(control.height, 18, named(control));
  });

  test("no control takes room it does not draw", () => {
    for (const control of controls) assert.equal(control.room, false, `${named(control)} has a part a mouse could meet beside it`);
  });

  test("a press on a control still lands on that control", () => {
    for (const control of controls) assert.deepEqual(control.lands, [true, true, true, true, true], named(control));
  });
});

for (const [what, size] of [
  ["a phone", { width: 390, height: 844 }],
  // Wide and touched: the header's links, the theme switch and the toolbar's formats show here, and not on a phone.
  ["a tablet on its side", { width: 1180, height: 820 }],
]) {
  describe(`under a finger, on every page of the site, on ${what}`, { skip }, () => {
    /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
    let screen;
    let seen = 0;
    before(async () => {
      screen = await launch();
    });
    after(() => screen?.close());

    for (const page of pages) {
      test(`${page.path}: each control with a class of the theme's is reached through 44px, and a press on it lands on it`, async () => {
        await screen.open(page.path, { ...size, touch: true });
        await screen.run("document.fonts.ready");
        const controls = JSON.parse(await screen.run(MEASURE_PAGE));
        seen += controls.length;
        // Room a control takes past its own edge is part of what its page can scroll to. No page may scroll sideways for it.
        const [wide, window] = JSON.parse(await screen.run("JSON.stringify([document.documentElement.scrollWidth, document.documentElement.clientWidth])"));
        assert.ok(wide <= window, `the page is ${wide}px wide in a ${window}px window`);
        for (const control of controls) {
          assert.ok(control.reach >= 43.99, `${named(control)} is reached through ${control.reach}px`);
          assert.deepEqual(control.lands, [true, true, true, true, true], `${named(control)}: a press on it lands elsewhere`);
        }
      });
    }

    test("the pages hold controls to measure", () => {
      assert.ok(seen >= 250, `only ${seen} controls were measured`);
    });
  });
}
