// A demo's controls, as the built pages hold them: which demos have which, that each class a control switches to has
// a rule in the site's stylesheet, and that every demo offers an appearance of its own. Needs `pnpm run build` first.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const OUT = new URL("../dist/", import.meta.url);
const built = existsSync(new URL("index.html", OUT));
const skip = built ? false : "there is no build in dist: run `pnpm run build` first";
const html = (path) => readFileSync(new URL(`${path.slice(1)}/index.html`, OUT), "utf8");
const css = built ? readdirSync(new URL("_astro/", OUT)).filter((name) => name.endsWith(".css")).map((name) => readFileSync(new URL(`_astro/${name}`, OUT), "utf8")).join("\n") : "";
const decode = (text) => text.replace(/&quot;/g, '"').replace(/&#34;/g, '"').replace(/&amp;/g, "&");
const attribute = (tag, name) => { const found = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return found ? decode(found[1]) : null; };

/** Each demo of a page: the section it is in and what its strip offers, in order. */
function stripsOf(path) {
  const page = html(path);
  const out = [];
  let section = "";
  for (const found of page.matchAll(/<section aria-labelledby="([^"]+)"|<div\b[^>]*\sdata-demo-controls(?=[\s=>])[^>]*>/g)) {
    if (found[1]) { section = found[1].replace(/-name$/, ""); continue; }
    // The strip, through to the close of its own box.
    const tags = /<(\/?)div\b[^>]*>/g;
    tags.lastIndex = found.index;
    let end = found.index;
    for (let depth = 0, tag = tags.exec(page); tag; tag = tags.exec(page)) {
      depth += tag[1] ? -1 : 1;
      if (depth === 0) { end = tags.lastIndex; break; }
    }
    const strip = page.slice(found.index, end);
    const picks = [...strip.matchAll(/<div\b[^>]*\sdata-demo-pick(?=[\s=>])[^>]*>/g)].map(([tag]) => ({ kind: "pick", label: attribute(tag, "aria-label"), on: attribute(tag, "data-on"), classes: JSON.parse(attribute(tag, "data-classes")) }));
    const switches = [...strip.matchAll(/<input\b[^>]*\sdata-demo-switch(?=[\s=>])[^>]*>/g)].map(([tag]) => ({ kind: "switch", on: attribute(tag, "data-on"), class: attribute(tag, "data-class"), attribute: attribute(tag, "data-attribute"), value: attribute(tag, "data-value") }));
    out.push({ section, strip, picks, switches, play: attribute(strip.match(/<button\b[^>]*\sdata-demo-play(?=[\s=>])[^>]*>/)?.[0] ?? "", "data-demo-play") });
  }
  return out;
}

test("every demo has a strip that waits for script, with an appearance of its own to choose", { skip }, () => {
  let count = 0;
  for (const path of ["/buttons", "/badges", "/code", "/dither", "/feedback", "/forms", "/icons", "/navigation", "/overlays", "/tables"]) {
    const demos = (html(path).match(/<div\b[^>]*\sdata-demo(?=[\s=>])/g) ?? []).length;
    const strips = stripsOf(path);
    assert.equal(strips.length, demos, `${path}: ${demos} demos and ${strips.length} strips`);
    for (const { strip } of strips) {
      // Dark and light as one choice of two, and increased contrast as a button of its own.
      const theme = strip.match(/<div\b[^>]*\sdata-demo-theme(?=[\s=>])[^>]*>([\s\S]*?)<\/div>/);
      assert.ok(theme, `${path}: a strip has no choice of theme`);
      assert.match(theme[0], /class="[^"]*\bsegmented\b[^"]*"[^>]*role="group"[^>]*aria-label="Appearance of this demo"|role="group"[^>]*aria-label="Appearance of this demo"[^>]*class="[^"]*\bsegmented\b/);
      assert.deepEqual([...theme[1].matchAll(/<button\b[^>]*>/g)].map(([tag]) => [attribute(tag, "data-value"), attribute(tag, "aria-label")]), [["dark", "Dark"], ["light", "Light"]]);
      assert.match(strip, /<button\b[^>]*\sdata-demo-contrast(?=[\s=>])[^>]*aria-label="Increase contrast"|<button\b[^>]*aria-label="Increase contrast"[^>]*\sdata-demo-contrast/);
      count += 1;
    }
    assert.match(html(path), /<div\b[^>]*\sdata-demo-controls(?=[\s=>])[^>]*\sdata-needs-script|<div\b[^>]*\sdata-needs-script[^>]*\sdata-demo-controls/);
  }
  assert.ok(count >= 40);
});

test("the demos that have controls are the ones the plan names, each with its own", { skip }, () => {
  const named = (path, section, at = 0) => stripsOf(path).filter((strip) => strip.section === section)[at];
  const size = (on, small) => ({ kind: "pick", label: "Size", on, classes: ["", small] });
  const off = (on, name, value = null) => ({ kind: "switch", on, class: null, attribute: name, value });
  assert.deepEqual([named("/buttons", "tones").picks, named("/buttons", "tones").switches], [[size(".btn", "btn-sm")], [off(".btn", "disabled")]]);
  assert.deepEqual(named("/buttons", "with-icons").picks, [size(".btn", "btn-sm")]);
  for (const section of ["soft", "with-icons"]) assert.deepEqual(named("/badges", section).switches, [{ kind: "switch", on: ".badge", class: "badge-outline", attribute: null, value: null }]);
  assert.deepEqual([named("/forms", "text-input").picks, named("/forms", "text-input").switches], [[size(".input", "input-sm")], [off(".input", "disabled"), off(".input", "aria-invalid", "true")]]);
  assert.deepEqual(named("/forms", "select").picks, [size(".select", "select-sm")]);
  assert.deepEqual(named("/forms", "checkbox").switches, [off(".checkbox", "disabled")]);
  assert.deepEqual(named("/forms", "radio").switches, [off(".radio", "disabled")]);
  assert.deepEqual(named("/forms", "toggle").switches, [off(".toggle", "disabled")]);
  assert.deepEqual(named("/tables", "table").switches, [
    { kind: "switch", on: "table", class: "table-hover", attribute: null, value: null },
    { kind: "switch", on: "table", class: "table-compact", attribute: null, value: null },
  ]);
  assert.deepEqual(named("/feedback", "alert").picks, [{ kind: "pick", label: "Tone", on: ".alert", classes: ["tone-critical", "tone-warning", "tone-normal", "tone-accent", ""] }]);
  assert.equal(named("/feedback", "toast").play, ".toast");
  // A demo with nothing of its own to switch offers the appearance alone.
  assert.deepEqual([named("/code", "keys").picks, named("/code", "keys").switches, named("/code", "keys").play], [[], [], null]);
});

test("each class a control switches to has a rule in the site's stylesheet, since Tailwind writes only what it reads", { skip }, () => {
  const asked = new Set();
  for (const path of ["/buttons", "/badges", "/feedback", "/forms", "/tables"]) {
    for (const strip of stripsOf(path)) {
      for (const pick of strip.picks) for (const name of pick.classes) if (name) asked.add(name);
      for (const one of strip.switches) if (one.class) asked.add(one.class);
    }
  }
  assert.ok(asked.size >= 8, [...asked].join(", "));
  for (const name of asked) assert.ok(css.includes(`.${name}`), `the site's stylesheet has no rule for ${name}`);
});
