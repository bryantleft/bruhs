// What only a browser can show of a tone: that its colors follow the nearest island and the contrast setting.
// Run with: pnpm run build && pnpm run test:browser
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { findChrome, launch } from "./drive.mjs";

const skip = findChrome() ? false : "no Chrome on this machine: set CHROME_PATH to run the browser tests";
const tokens = JSON.parse(readFileSync(new URL("../../../../packages/ui/src/lib/tokens.json", import.meta.url), "utf8"));

describe("tones, in a browser", { skip }, () => {
  /** @type {NonNullable<Awaited<ReturnType<typeof launch>>>} */
  let desk;
  before(async () => {
    desk = await launch();
    await desk.open("/roles");
  });
  after(() => desk?.close());

  /**
   * A color as the pixel a canvas paints for it, so two ways of writing one color compare equal. The value is put on
   * an element first, since a canvas takes no variable.
   */
  const PAINT = `(value, holder) => {
    const probe = document.createElement("span");
    probe.style.color = value;
    holder.append(probe);
    const context = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { colorSpace: "srgb" });
    context.fillStyle = getComputedStyle(probe).color;
    context.fillRect(0, 0, 1, 1);
    probe.remove();
    return [...context.getImageData(0, 0, 1, 1).data];
  }`;

  /** The tone's ink and soft text as painted, inside the islands given, outermost first. `root` goes on the page's root. */
  const tonedIn = (tone, islands, root = {}) =>
    desk
      .run(`(() => {
        const paint = ${PAINT};
        const root = ${JSON.stringify(root)};
        for (const [name, value] of Object.entries(root)) document.documentElement.setAttribute(name, value);
        const host = document.createElement("div");
        let inner = host;
        for (const island of ${JSON.stringify(islands)}) {
          const next = document.createElement("div");
          for (const [name, value] of Object.entries(island)) next.setAttribute(name, value);
          inner.append(next);
          inner = next;
        }
        const toned = document.createElement("span");
        toned.className = ${JSON.stringify(tone)};
        inner.append(toned);
        document.body.append(host);
        const out = { ink: paint("var(--tone-ink)", toned), softText: paint("var(--tone-soft-text)", toned) };
        host.remove();
        for (const name of Object.keys(root)) document.documentElement.removeAttribute(name);
        return JSON.stringify(out);
      })()`)
      .then(JSON.parse);

  /** A palette token as painted. */
  const token = (name) => desk.run(`JSON.stringify((${PAINT})(${JSON.stringify(tokens.colors[name].value)}, document.body))`).then(JSON.parse);
  const near = (a, b) => a.every((channel, at) => Math.abs(channel - b[at]) <= 1);

  test("a tone takes the colors of the nearest island, with or without increased contrast", async () => {
    const cases = [
      [[], "pandan-400", "pandan-200"],
      [[{ "data-theme": "light" }], "pandan-700", "pandan-800"],
      [[{ "data-theme": "light", "data-contrast": "more" }], "pandan-800", "pandan-900"],
      [[{ "data-theme": "dark", "data-contrast": "more" }], "pandan-300", "pandan-100"],
      // An island inside an island: the nearest one decides.
      [[{ "data-theme": "light" }, { "data-theme": "dark" }], "pandan-400", "pandan-200"],
      // Contrast asked for on an island stays with that island: the one inside it says nothing, so it is plain.
      [[{ "data-theme": "dark", "data-contrast": "more" }, { "data-theme": "light" }], "pandan-700", "pandan-800"],
      // Asked for on the root, it reaches every island.
      [[{ "data-theme": "light" }], "pandan-800", "pandan-900", { "data-contrast": "more" }],
      [[], "pandan-300", "pandan-100", { "data-contrast": "more" }],
    ];
    for (const [islands, ink, softText, root] of cases) {
      const got = await tonedIn("tone-pandan", islands, root);
      assert.ok(near(got.ink, await token(ink)), `ink in ${JSON.stringify(islands)}: ${got.ink} is not ${ink}`);
      assert.ok(near(got.softText, await token(softText)), `soft text in ${JSON.stringify(islands)}: ${got.softText} is not ${softText}`);
    }
  });

  test("a tone named for a meaning paints as its fruit does", async () => {
    for (const [meaning, fruit] of Object.entries(tokens.toneMeanings)) {
      for (const islands of [[], [{ "data-theme": "light" }]]) assert.deepEqual(await tonedIn(`tone-${meaning}`, islands), await tonedIn(`tone-${fruit}`, islands), `tone-${meaning}`);
    }
  });

  test("a fruit's tone is that fruit, in dark and in light", async () => {
    assert.ok(near((await tonedIn("tone-persimmon", [])).ink, await token("persimmon-400")));
    assert.ok(near((await tonedIn("tone-persimmon", [{ "data-theme": "light" }])).ink, await token("persimmon-700")));
    assert.ok(near((await tonedIn("tone-lychee", [{ "data-theme": "light" }])).ink, await token("lychee-700")));
    assert.ok(near((await tonedIn("tone-lychee", [{ "data-theme": "light" }])).softText, await token("lychee-800")));
  });

  /**
   * What a badge with no tone of its own is drawn in, at the end of a chain of elements, outermost first. Each link
   * of the chain is its attributes, so a toned section, an island or both can sit around the badge.
   */
  const badgeIn = (chain) =>
    desk
      .run(`(() => {
        const paint = ${PAINT};
        const host = document.createElement("div");
        let inner = host;
        for (const link of ${JSON.stringify(chain)}) {
          const next = document.createElement("div");
          for (const [name, value] of Object.entries(link)) next.setAttribute(name, value);
          inner.append(next);
          inner = next;
        }
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = "Live";
        inner.append(badge);
        document.body.append(host);
        const out = { words: paint(getComputedStyle(badge).color, badge), ink: paint("var(--tone-ink, transparent)", badge) };
        host.remove();
        return JSON.stringify(out);
      })()`)
      .then(JSON.parse);

  test("a tone set outside an island takes the island's appearance inside it", async () => {
    // A custom property is worked out where it is declared. Set on a section alone, the tone would carry the dark
    // values into a light island: light words on a light surface.
    const cases = [
      [[{ class: "tone-pandan" }], "pandan-200", "pandan-400"],
      [[{ class: "tone-pandan" }, { "data-theme": "light" }], "pandan-800", "pandan-700"],
      [[{ class: "tone-pandan" }, { "data-theme": "light", "data-contrast": "more" }], "pandan-900", "pandan-800"],
      [[{ class: "tone-pandan" }, { "data-theme": "light" }, { "data-theme": "dark" }], "pandan-200", "pandan-400"],
      [[{ "data-theme": "light" }, { class: "tone-pandan" }, { "data-theme": "dark", "data-contrast": "more" }], "pandan-100", "pandan-300"],
    ];
    for (const [chain, words, ink] of cases) {
      const got = await badgeIn(chain);
      assert.ok(near(got.words, await token(words)), `words in ${JSON.stringify(chain)}: ${got.words} is not ${words}`);
      assert.ok(near(got.ink, await token(ink)), `ink in ${JSON.stringify(chain)}: ${got.ink} is not ${ink}`);
    }
  });

  test("under two tones an island takes the nearer one, whichever the stylesheet lists last", async () => {
    for (const [outer, inner] of [["pandan", "lychee"], ["lychee", "pandan"]]) {
      const got = await badgeIn([{ class: `tone-${outer}` }, { class: `tone-${inner}` }, { "data-theme": "light" }]);
      assert.ok(near(got.words, await token(`${inner}-800`)), `inside ${outer} then ${inner}: ${got.words}`);
    }
  });

  test("tone-none takes a tone away, for what is inside it and for an island inside that", async () => {
    const neutral = await badgeIn([]);
    const lightNeutral = await badgeIn([{ "data-theme": "light" }]);
    assert.deepEqual(await badgeIn([{ class: "tone-pandan" }, { class: "tone-none" }]), neutral);
    assert.deepEqual(await badgeIn([{ class: "tone-pandan" }, { class: "tone-none" }, { "data-theme": "light" }]), lightNeutral);
    assert.deepEqual(await badgeIn([{ class: "tone-pandan" }, { "data-theme": "light", class: "tone-none" }]), lightNeutral);
    // With no tone anywhere, the ink is unset and a component falls back to its own color.
    assert.deepEqual(neutral.ink, [0, 0, 0, 0]);
    assert.notDeepEqual((await badgeIn([{ class: "tone-pandan" }])).ink, [0, 0, 0, 0]);
  });

  test("a tone stays its fruit when an app gives a role another color", async () => {
    // tone-persimmon is persimmon, and tone-accent is persimmon under another name. Neither reads the accent role.
    for (const name of ["tone-persimmon", "tone-accent"]) {
      const got = await badgeIn([{ style: "--role-accent: blue; --role-accent-soft-text: blue", class: name }]);
      assert.ok(near(got.ink, await token("persimmon-400")), `${name}: ${got.ink}`);
      assert.ok(near(got.words, await token("persimmon-200")), `${name}: ${got.words}`);
    }
  });
});
