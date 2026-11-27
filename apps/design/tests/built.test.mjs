// Holds the built site to the page list. Reads `dist`, so it needs `pnpm run build` first: `pnpm run check` does both.
// Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { describe, test } from "node:test";
import { gzipSync } from "node:zlib";
import { dataUrl, drawingOf, svgOf } from "../../../packages/ui/src/lib/icons/table.mjs";
import { colorHtml } from "../src/site/color-html.ts";
import { cutGuide, expand, outlineOf } from "../src/site/guide.ts";
import { highlight } from "../src/site/highlight.ts";
import { FACE_ICONS, FRUIT_ICONS } from "../src/site/icons.ts";
import { GROUPS, neighbours, pageAt, pages } from "../src/site/pages.ts";

const OUT = new URL("../dist/", import.meta.url);
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const guide = cutGuide(read("../../../packages/ui/AGENTS.md"));
const changelog = read("../../../packages/ui/CHANGELOG.md");
const outline = (page) => outlineOf(page, guide.blocks, changelog);

/** Every page: all of them are in the shell now. */
const MOVED = pages.map((page) => page.path);

const fileOf = (path) => new URL(path === "/" ? "index.html" : `${path.slice(1)}/index.html`, OUT);
const built = existsSync(fileOf("/"));
const html = (path) => readFileSync(fileOf(path), "utf8");

const decode = (text) => text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const text = (markup) => decode(markup.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

/** The markup of the first element that carries a marker attribute, through to its closing tag. */
function region(page, marker) {
  const open = page.search(new RegExp(`<([a-z0-9]+)\\b[^>]*\\s${marker}(?=[\\s=>])`));
  assert.ok(open >= 0, `no element with ${marker}`);
  const name = page.slice(open + 1).match(/^[a-z0-9]+/)[0];
  const tags = new RegExp(`<(/?)${name}\\b[^>]*>`, "g");
  tags.lastIndex = open;
  for (let depth = 0, tag = tags.exec(page); tag; tag = tags.exec(page)) {
    depth += tag[1] ? -1 : 1;
    if (depth === 0) return page.slice(open, tags.lastIndex);
  }
  throw new Error(`the element with ${marker} never closes`);
}

const links = (markup) => [...markup.matchAll(/<a\b[^>]*>/g)].map(([tag]) => ({ href: attribute(tag, "href"), current: attribute(tag, "aria-current") }));
/** Section headings carry `data-heading`, so a heading inside a demo is not mistaken for one. */
const headings = (markup) => [...markup.matchAll(/<h([23])\b[^>]*\sdata-heading(?=[\s=>])[^>]*>/g)].map(([tag, level]) => ({ level: Number(level), id: attribute(tag, "id") }));

/** Every demo on a page: the markup it renders and the code it prints. */
function demos(markup) {
  const found = [];
  for (const match of markup.matchAll(/<div\b[^>]*\sdata-demo(?=[\s=>])/g)) {
    const demo = region(markup.slice(match.index), "data-demo");
    const preview = region(demo, "data-demo-preview");
    const open = preview.match(/^<div\b[^>]*>/)[0];
    found.push({
      open,
      rendered: preview.slice(open.length, -"</div>".length),
      code: decode(demo.match(/<pre class="shiki[^>]*><code>([\s\S]*?)<\/code><\/pre>/)[1].replace(/<[^>]*>/g, "").replace(/&#x([0-9A-Fa-f]+);/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))),
      note: /<p\b[^>]*>[^<]*dark-only[^<]*<\/p>/.test(demo),
    });
  }
  return found;
}
const squash = (value) => value.replace(/\s+/g, " ").trim();
const FRUIT = /\b(?:lychee|persimmon|durian|pandan|blueberry|mangosteen|dragonfruit|rambutan|longan)-\d{2,3}\b|\bwhite\b/;

/** The newest change among the files a build reads. */
function newestSource() {
  let newest = 0;
  const visit = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const at = new URL(entry.isDirectory() ? `${entry.name}/` : entry.name, folder);
      if (entry.isDirectory()) visit(at);
      else newest = Math.max(newest, statSync(at).mtimeMs);
    }
  };
  visit(new URL("../src/", import.meta.url));
  for (const file of ["../../../packages/ui/AGENTS.md", "../../../packages/ui/CHANGELOG.md", "../../../packages/ui/src/lib/tokens.json", "../../../packages/ui/src/styles/components.css"]) newest = Math.max(newest, statSync(new URL(file, import.meta.url)).mtimeMs);
  return newest;
}

test("there is a build, and it is of the source as it stands", () => {
  // Every test below reads `dist`. With none they would all be skipped, and with an old one they would pass or fail
  // for a site that is no longer the source's.
  assert.ok(built, "there is no build in dist: run `pnpm run build` first");
  assert.ok(statSync(fileOf("/")).mtimeMs >= newestSource(), "dist is older than the source: run `pnpm run build` first");
});

describe("the built site", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
  /** Every element that copies a token: its id and what it copies as. */
  const copyables = (markup) =>
    [...markup.matchAll(/<button\b[^>]*\sdata-copy="([^"]*)"[^>]*>/g)].map(([tag, json]) => ({ id: attribute(tag, "id"), copies: JSON.parse(decode(json)), filter: attribute(tag, "data-filter") }));

  test("/colors has nine bands of eleven shades, each with every format", () => {
    const shades = copyables(html("/colors"));
    assert.equal(shades.length, 99);
    assert.equal(new Set(shades.map((shade) => shade.id)).size, 99);
    for (const shade of shades) assert.deepEqual(Object.keys(shade.copies), ["class", "variable", "value", "hex", "swift"], shade.id);
    assert.deepEqual(shades.find((shade) => shade.id === "persimmon-500").copies.hex, "#da7825");
    assert.match(shades.find((shade) => shade.id === "persimmon-500").filter, /persimmon-500/);
  });

  test("/badges draws its badges with the classes, in the page's own appearance", () => {
    const markup = html("/badges");
    const shown = demos(markup);
    assert.equal(shown.length >= 3, true);
    for (const demo of shown) {
      assert.equal(demo.note, false, "a badge demo still says it is dark-only");
      assert.equal(attribute(demo.open, "data-theme"), undefined, "a badge demo is still held in dark");
      assert.equal(FRUIT.test(demo.code), false, `a badge demo names a raw color: ${demo.code.slice(0, 80)}`);
    }
    const all = shown.map((demo) => demo.code).join("\n");
    for (const tone of ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit"]) assert.ok(all.includes(`class="badge tone-${tone}"`) && all.includes(`class="badge badge-outline tone-${tone}"`), tone);
    for (const meaning of ["accent", "normal", "warning", "critical"]) assert.ok(all.includes(`tone-${meaning}`), meaning);
    assert.ok(all.includes('class="badge"'), "no neutral badge");
  });

  test("/navigation has a section for the link, the tabs, the breadcrumb and the disclosure", () => {
    const markup = html("/navigation");
    assert.deepEqual(headings(markup).map((heading) => heading.id), ["link", "tabs", "breadcrumb", "disclosure"]);
    const all = demos(markup).map((demo) => demo.code).join("\n");
    for (const text of ['class="link"', 'class="link link-quiet"', 'class="link tone-']) assert.ok(all.includes(text), text);
    // Tabs that swap a panel, with one that is hidden, and tabs that are pages.
    for (const text of ['class="tabs" role="tablist"', 'role="tab"', "aria-controls=", 'aria-selected="true"', 'tabindex="-1"', 'role="tabpanel"', " hidden", '<nav class="tabs"', 'class="tab" aria-current="page"']) assert.ok(all.includes(text), text);
    // Each tab names a panel that is on the page, and each panel the tab it belongs to.
    const controls = [...all.matchAll(/aria-controls="([^"]+)"/g)].map((match) => match[1]);
    assert.ok(controls.length >= 3, `${controls.length} tabs name a panel`);
    for (const id of controls) assert.match(all, new RegExp(`role="tabpanel" id="${id}" aria-labelledby="[^"]+"`), id);
    for (const text of ['<nav aria-label="Breadcrumb">', '<ol role="list" class="breadcrumb">', 'aria-current="page"']) assert.ok(all.includes(text), text);
    for (const text of ['<details class="disclosure"', 'class="disclosure-group"', 'name="', "<summary>"]) assert.ok(all.includes(text), text);
    // The carets are the class's: none is written.
    assert.doesNotMatch(all, /icon-caret-right/);
  });

  test("/feedback has a section for the alert, for progress and meter and for the skeleton, before the spinner and the empty state", () => {
    const markup = html("/feedback");
    assert.deepEqual(headings(markup).map((heading) => heading.id), ["alert", "toast", "progress-and-meter", "skeleton", "spinner", "empty-state", "rules"]);
    const all = demos(markup).map((demo) => demo.code).join("\n");
    // An alert in each of the three tones that mean something, and one with none. Each toned one says what it is
    // with an icon as well, and the one that reports a failure is an alert to a screen reader.
    for (const text of ['<div class="alert tone-critical" role="alert">', '<div class="alert tone-warning" role="status">', '<div class="alert tone-normal" role="status">', '<div class="alert">', '<p class="alert-title">', 'class="btn btn-soft-danger btn-sm"', 'class="link"']) assert.ok(all.includes(text), text);
    const toned = all.match(/<div class="alert tone-[a-z]+"[^>]*>\s*<[^>]*>/g) ?? [];
    assert.equal(toned.length, 3);
    for (const alert of toned) assert.match(alert, />\s*<span class="icon-[a-z-]+">$/, `${alert.slice(0, 60)} has no icon first`);
    // Every bar has a name, by a label or an aria-label, and words inside it for a browser that draws neither element.
    const bars = [...all.matchAll(/<(progress|meter)\b([^>]*)>([^<]*)<\/\1>/g)];
    assert.ok(bars.filter(([, tag]) => tag === "progress").length >= 2 && bars.filter(([, tag]) => tag === "meter").length >= 2, `${bars.length} bars`);
    for (const [whole, tag, attributes, words] of bars) {
      assert.match(attributes, new RegExp(`\\sclass="${tag}(?: tone-[a-z]+)?"`), whole);
      const id = attributes.match(/\sid="([^"]+)"/)?.[1];
      assert.ok(/\saria-label="[^"]+"/.test(attributes) || (id && all.includes(`<label for="${id}">`)), `${whole} has no name`);
      assert.ok(words.trim().length > 0, `${whole} holds no words`);
    }
    assert.ok(bars.some(([, tag, attributes]) => tag === "progress" && !/\svalue=/.test(attributes)), "no progress without a value");
    assert.ok(bars.some(([, tag, attributes]) => tag === "meter" && /\slow="\d+" high="\d+" optimum="\d+"/.test(attributes)), "no meter that judges its value");
    // A skeleton is decoration inside a region that says it is busy, and says Loading once.
    assert.match(all, /aria-busy="true"/);
    for (const skeleton of all.match(/<div class="skeleton[^>]*>/g) ?? []) assert.match(skeleton, /\saria-hidden="true"/, skeleton);
    assert.equal((all.match(/>Loading</g) ?? []).length, 1);
  });

  test("/overlays has a section for the sheet after the dialog, with a sheet that a button opens", () => {
    const markup = html("/overlays");
    assert.deepEqual(headings(markup).map((heading) => heading.id), ["dialog", "sheet", "menu", "tooltip", "command-palette", "layers"]);
    const sheet = demos(markup).find((demo) => /<dialog\b[^>]*\sclass="sheet\b/.test(demo.code));
    assert.ok(sheet, "no demo holds a sheet");
    for (const text of ['onclick="share.showModal()"', '<dialog id="share" class="sheet', 'aria-labelledby="share-title"', 'id="share-title"', '<form method="dialog"']) assert.ok(sheet.code.includes(text), text);
    // Every row in it closes it: each is a button of the form.
    assert.ok((sheet.code.match(/<button value="[a-z]+" class="menu-item/g) ?? []).length >= 2, "the sheet holds no rows");
    // The site's own stylesheet no longer writes the class: the page's sheet of pages is the theme's.
    assert.match(markup, /<dialog\b[^>]*\sdata-pages-sheet\b[^>]*\sclass="sheet"/);
  });

  test("/feedback shows toasts as they are written: one with an action, one that failed, one plain", () => {
    const all = demos(html("/feedback")).map((demo) => demo.code).join("\n");
    const toasts = all.match(/<div class="toast[^>]*>[\s\S]*?<\/div>/g) ?? [];
    assert.ok(toasts.length >= 3, `${toasts.length} toasts`);
    // Each is a status, and the one that reports a failure an alert.
    for (const toast of toasts) assert.match(toast, /^<div class="toast(?: tone-[a-z]+)?" role="(?:status|alert)">/, toast.slice(0, 80));
    assert.ok(toasts.some((toast) => toast.startsWith('<div class="toast tone-critical" role="alert">')), "no toast reports a failure");
    assert.ok(toasts.some((toast) => /<button type="button" class="btn btn-ghost btn-sm">[^<]+<\/button>/.test(toast)), "no toast has an action");
    assert.ok(toasts.some((toast) => !/<span class="icon-/.test(toast) && !/<button/.test(toast)), "no toast is words alone");
    // Its words are a paragraph, which takes the room there is.
    for (const toast of toasts) assert.match(toast, /<p>[^<]+<\/p>/, toast.slice(0, 80));
  });

  test("/feedback has four buttons that make live toasts, and prints the call each one makes, which is the page's own", () => {
    const markup = html("/feedback");
    const live = demos(markup).find((demo) => demo.code.includes("data-toast="));
    assert.ok(live, "no demo makes a toast");
    const names = [...live.code.matchAll(/<button type="button" class="btn btn-outline" data-toast="([a-z]+)">[^<]+<\/button>/g)].map((found) => found[1]);
    assert.deepEqual(names, ["plain", "undo", "failed", "stays"]);
    // The printed script is what a reader copies, and it has a button of its own to copy it.
    const block = region(markup, "data-demo-script");
    const printed = decode(attribute(block.match(/<button\b[^>]*\sdata-copy-text="[^"]*"[^>]*>/)[0], "data-copy-text"));
    assert.match(block, />Copy script</);
    assert.match(printed, /^import \{ toast \} from "@bruhs\/theme\/script";\n/);
    const calls = printed.split("\n").filter((line) => line.startsWith("toast("));
    assert.equal(calls.length, names.length);
    // What is printed is not what runs, so the two are held together here: each call is in the page's script, one to
    // a button, in the order of the buttons.
    const own = read("../src/scripts/demos.ts");
    for (const [at, call] of calls.entries()) assert.ok(own.includes(`  ${names[at]}: () => ${call.replace(/;$/, "")},`), `${names[at]} does not make ${call}`);
    // A tone and an icon are whole classes there, which is how the site's stylesheet comes to hold them.
    assert.deepEqual([...printed.matchAll(/(?:tone|icon): "([a-z-]+)"/g)].map((found) => found[1]), ["icon-trash", "tone-critical", "icon-warning-circle", "tone-normal", "icon-check"]);
  });

  test("/overlays has a palette the script filters, with a row that a word not written on it finds", () => {
    const code = demos(html("/overlays")).find((demo) => demo.code.includes('class="dialog palette"')).code;
    assert.ok(code.includes('<dialog id="commands" class="dialog palette" aria-label="Commands" data-filter>'), "the palette does not ask to be filtered");
    assert.match(code, /id="command-dark"[^>]*\sdata-keywords="night"/);
    // The site's search has Command K, so this one takes no key of its own.
    assert.doesNotMatch(code, /data-hotkey/);
  });

  test("/overlays has two menus that open: one of actions, and one with a row that is the choice made", () => {
    const shown = demos(html("/overlays")).filter((demo) => / popover class="popover/.test(demo.code));
    assert.equal(shown.length, 2);
    for (const demo of shown) {
      // A button opens it and says what it opens. Each row that can be used closes it.
      const id = demo.code.match(/<div id="([a-z-]+)" popover class="popover w-64" role="menu" aria-label="[^"]+">/)?.[1];
      assert.ok(id, demo.code.slice(0, 120));
      assert.match(demo.code, new RegExp(`<button type="button" class="btn btn-soft pr-2" popovertarget="${id}" aria-haspopup="menu">`));
      const rows = demo.code.match(/<button type="button" class="[^"]*\bmenu-item\b[^"]*" role="menuitem(?:radio)?"[^>]*>/g) ?? [];
      assert.ok(rows.length >= 4, `${id} has ${rows.length} rows`);
      for (const row of rows) assert.ok(/\s(?:disabled|aria-disabled="true")/.test(row) || row.includes(`popovertarget="${id}" popovertargetaction="hide"`), `${row} neither closes its menu nor is disabled`);
      assert.ok(rows.some((row) => /\s(?:disabled|aria-disabled="true")/.test(row)), `${id} has no row that can't be used`);
    }
    const [actions, choice] = shown.map((demo) => demo.code);
    assert.match(actions, /class="menu-item menu-item-danger" role="menuitem"/);
    assert.equal((choice.match(/role="menuitemradio" aria-checked="true"/g) ?? []).length, 1);
    assert.equal((choice.match(/role="menuitemradio" aria-checked="false"/g) ?? []).length, 3);
    // No menu is held open for show any more: the kitchen sink has one that is.
    assert.doesNotMatch(demos(html("/overlays")).map((demo) => demo.code).join("\n"), /data-highlighted/);
  });

  test("the site loads the theme's script once, in its shell", () => {
    const shell = read("../src/layouts/Shell.astro");
    assert.equal((shell.match(/import "@bruhs\/theme\/script";/g) ?? []).length, 1);
    // And no script of the site's own does what it does.
    assert.doesNotMatch(read("../src/scripts/demos.ts"), /indeterminate = true/);
  });

  test("/overlays has a command palette that a button opens, with its field, its groups, its status line and its keys", () => {
    const palette = demos(html("/overlays")).find((demo) => demo.code.includes('class="dialog palette"'));
    assert.ok(palette, "no demo holds a palette");
    const code = palette.code;
    for (const text of ['onclick="commands.showModal()"', '<dialog id="commands" class="dialog palette"', '<div class="palette-field">', 'role="combobox"', 'aria-controls="command-list"', '<div class="palette-list" id="command-list" role="listbox"', '<p class="palette-status" role="status"></p>', '<div class="palette-keys" aria-hidden="true">', '<form method="dialog">']) assert.ok(code.includes(text), text);
    // Eight rows in two groups. Each is an option that Tab passes by, and one is where the keys are.
    assert.equal((code.match(/<p class="palette-heading" role="presentation">/g) ?? []).length, 2);
    const rows = code.match(/<button type="button" class="menu-item" role="option"[^>]*>/g) ?? [];
    assert.equal(rows.length, 8);
    for (const row of rows) assert.match(row, /\sid="[a-z-]+"[^>]*\stabindex="-1"/, row);
    assert.equal(rows.filter((row) => /aria-selected="true"/.test(row)).length, 1);
    const marked = rows.find((row) => /aria-selected="true"/.test(row)).match(/\sid="([^"]+)"/)[1];
    assert.ok(code.includes(`aria-activedescendant="${marked}"`), "the field does not name the row the keys are on");
  });

  test("/tables has a section for the table, for sorting and for choosing rows", () => {
    const markup = html("/tables");
    assert.deepEqual(headings(markup).map((heading) => heading.id), ["table", "sorting", "choosing-rows"]);
    const shown = demos(markup);
    const all = shown.map((demo) => demo.code).join("\n");
    for (const text of ['<table class="table table-hover">', 'class="table table-compact"', "<caption>", "<tfoot>", 'class="badge tone-', '<th scope="row">']) assert.ok(all.includes(text), text);
    // A number sits right in figures of one width, and keeps its unit beside it.
    const numbers = all.match(/<td class="[^"]*\btabular-nums\b[^"]*">/g) ?? [];
    assert.ok(numbers.length >= 16, `${numbers.length} cells hold a number`);
    for (const cell of numbers) assert.match(cell, /class="text-right whitespace-nowrap tabular-nums"/, cell);
    // A heading that sorts: a button in it, and aria-sort on it, one of them saying which way.
    assert.match(all, /<th scope="col" aria-sort="none"><button type="button">[^<]+<\/button><\/th>/);
    assert.match(all, /<th scope="col" aria-sort="descending" class="text-right"><button type="button">[^<]+<\/button><\/th>/);
    // A wide table sits in a box that scrolls sideways, has a name and takes focus.
    assert.match(all, /<div class="overflow-x-auto" role="region" aria-label="[^"]+" tabindex="0">\s*<table class="table/);
    // A chosen row, said twice: by the attribute and by a checked box in a label that is its target under a finger.
    assert.match(all, /<tr aria-selected="true">\s*<td[^>]*><label class="choice[^"]*"><input type="checkbox"[^>]*\schecked[^>]*\/><\/label><\/td>/);
    // Every heading cell says what it heads.
    for (const cell of all.match(/<th\b[^>]*>/g) ?? []) assert.match(cell, /\sscope="(?:col|row)"/, cell);
    for (const demo of shown) assert.doesNotMatch(demo.code, FRUIT, "a table demo names a raw color");
  });

  test("/roles shows the eleven tones, each drawn in dark and in light by its own class", () => {
    const markup = html("/roles");
    assert.ok(headings(markup).some((heading) => heading.id === "tones"), "no Tones section");
    const names = ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit", "accent", "normal", "warning", "critical"].map((name) => `tone-${name}`);
    for (const name of names) {
      const row = region(markup, `id="${name}"`);
      assert.equal(JSON.parse(decode(attribute(row.match(/^<button\b[^>]*>/)[0], "data-copy"))).class, name);
      // The sample is the tone at work: an island of each appearance that carries the class.
      for (const theme of ["dark", "light"]) assert.match(row, new RegExp(`<span\\b[^>]*\\sdata-theme="${theme}"[^>]*\\sclass="[^"]*\\b${name}\\b`), `${name} has no ${theme} sample`);
    }
    // A meaning says which fruit it is.
    assert.match(text(region(markup, 'id="tone-critical"')), /tone-lychee/);
  });

  test("/roles shows tone-none taking a tone away: a badge inside a toned sample, and one put back to neutral", () => {
    const row = region(html("/roles"), 'id="tone-none"');
    assert.equal(JSON.parse(decode(attribute(row.match(/^<button\b[^>]*>/)[0], "data-copy"))).class, "tone-none");
    for (const theme of ["dark", "light"]) {
      const sample = row.match(new RegExp(`<span\\b[^>]*\\sdata-theme="${theme}"[^>]*\\sclass="[^"]*\\btone-pandan\\b[^"]*"[^>]*>([\\s\\S]*?)</span>\\s*</span>`))?.[0] ?? "";
      assert.match(sample, /class="badge"/, `${theme}: no badge that takes the tone`);
      assert.match(sample, /class="badge tone-none"/, `${theme}: no badge that gives it up`);
    }
  });

  test("/roles has a row per public role, with what it is for", () => {
    const markup = html("/roles");
    const rows = copyables(markup);
    // The 29 public roles, and the eleven tones and tone-none, which have tests of their own.
    assert.equal(rows.filter((row) => !row.id.startsWith("tone-")).length, 29);
    assert.equal(rows.length, 29 + 12);
    assert.deepEqual(rows.find((row) => row.id === "accent-fill").copies, { class: "bg-accent-fill", variable: "var(--role-accent-fill)", swift: "BruhsColor.accentFill" });
    assert.match(text(region(markup.slice(markup.indexOf('id="canvas"') - 400), 'id="canvas"')), /The page/);
  });

  test("the toolbar offers each page's formats, with Class pressed", () => {
    const formats = (path) => [...html(path).matchAll(/<button\b[^>]*\sdata-set-format="([a-z]+)"[^>]*>([\s\S]*?)<\/button>/g)].map(([tag, id, label]) => [id, text(label), attribute(tag, "aria-pressed")]);
    assert.deepEqual(formats("/colors"), [["class", "Class", "true"], ["variable", "Variable", "false"], ["value", "OKLCH", "false"], ["hex", "Hex", "false"], ["swift", "Swift", "false"]]);
    assert.deepEqual(formats("/roles").map(([id]) => id), ["class", "variable", "swift"]);
  });

  test("no page types a value the token file holds", () => {
    // A duration, an easing or a radius written by hand in a page would drift from the theme.
    const file = JSON.parse(read("../../../packages/ui/src/lib/tokens.json"));
    const values = [...Object.values(file.duration), ...Object.values(file.ease), ...Object.values(file.radius)].filter((value) => value !== "9999px");
    for (const name of ["motion", "radius", "spacing", "elevation", "surfaces", "typography", "overlays"]) {
      const source = read(`../src/pages/${name}.astro`);
      for (const value of values) assert.ok(!source.includes(value), `src/pages/${name}.astro types ${value}`);
    }
  });

  test("/motion shows the four ways to enter and leave, each with both classes to copy and a sample to play", () => {
    const markup = html("/motion");
    assert.ok(headings(markup).some((heading) => heading.id === "enter-and-leave"), "no Enter and leave section");
    const rows = [...markup.matchAll(/<li\b[^>]*\sdata-enter="([^"]+)"[^>]*>/g)];
    assert.deepEqual(rows.map((row) => row[1]), ["animate-fade-in", "animate-rise-in", "animate-drop-in", "animate-pop-in"]);
    assert.deepEqual(rows.map(([tag]) => attribute(tag, "data-leave")), ["animate-fade-out", "animate-rise-out", "animate-drop-out", "animate-pop-out"]);
    for (const name of ["fade", "rise", "drop", "pop"]) {
      for (const way of ["in", "out"]) {
        const button = markup.match(new RegExp(`<button\\b[^>]*\\sid="animate-${name}-${way}"[^>]*>`))?.[0];
        assert.ok(button, `animate-${name}-${way} has no button`);
        assert.equal(JSON.parse(decode(attribute(button, "data-copy"))).class, `animate-${name}-${way}`);
      }
    }
    assert.equal([...markup.matchAll(/<button\b[^>]*\sdata-enter-play(?=[\s=>])/g)].length, 4);
    assert.equal([...markup.matchAll(/<[a-z]+\b[^>]*\sdata-enter-sample(?=[\s=>])/g)].length, 4);
  });

  test("/motion plays on a press, never on hover alone", () => {
    const markup = html("/motion");
    const rows = [...markup.matchAll(/<li\b[^>]*\sdata-motion(?=[\s=>])[^>]*>/g)];
    const plays = [...markup.matchAll(/<button\b[^>]*\sdata-motion-play(?=[\s=>])/g)];
    assert.equal(rows.length, 9);
    assert.equal(plays.length, 9);
    assert.equal([...markup.matchAll(/<input\b[^>]*\sdata-motion-scrub(?=[\s=>])/g)].length, 4);
    assert.doesNotMatch(region(markup, "data-page-main"), /group-hover:left|hover:left/);
    for (const [tag] of rows) {
      assert.match(attribute(tag, "data-duration"), /^\d+$/, tag);
      assert.match(attribute(tag, "data-easing"), /^cubic-bezier\(/, tag);
    }
  });

  test("/typography has a tester, and a specimen for every family and text role", () => {
    const markup = html("/typography");
    assert.match(markup, /<input\b[^>]*\sdata-type-tester(?=[\s=>])/);
    assert.equal([...markup.matchAll(/\sdata-specimen(?=[\s=>])/g)].length, 5 + 21);
    for (const id of ["font-krypton", "text-display-lg", "text-eyebrow"]) assert.match(markup, new RegExp(`\\sid="${id}"`), id);
  });

  const mdOf = (page) => new URL(page.path === "/" ? "index.md" : `${page.path.slice(1)}.md`, OUT);
  const firstSentence = (markdown) => {
    // The first line of prose, without Markdown's marks, up to its first full stop.
    const line = markdown.split("\n").find((candidate) => /^[A-Z`]/.test(candidate) && !candidate.startsWith("```")) ?? "";
    return line.replace(/`/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").split(/(?<=\.)\s/)[0].trim();
  };

  test("every page has plain text at its address plus .md, and says so in its head", () => {
    for (const page of pages) {
      assert.ok(existsSync(mdOf(page)), `${page.path} has no .md`);
      const markdown = readFileSync(mdOf(page), "utf8");
      assert.ok(markdown.startsWith(`# ${page.name}\n\n${page.line}.\n`), page.path);
      const href = page.path === "/" ? "/index.md" : `${page.path}.md`;
      assert.match(html(page.path), new RegExp(`<link\\b[^>]*rel="alternate"[^>]*type="text/markdown"[^>]*href="${href.replace(/[.]/g, "\\.")}"`), page.path);
    }
  });

  test("a page's plain text carries the guide word for word", () => {
    const motion = readFileSync(mdOf(pageAt("/motion")), "utf8");
    assert.ok(motion.includes("| `duration-fast` | 150ms | Hover, button press, small state changes (default) |"));
    assert.ok(readFileSync(mdOf(pageAt("/changelog")), "utf8").includes(changelog.trim().split("\n").slice(2).join("\n").trim().slice(0, 200)));
    assert.ok(readFileSync(mdOf(pageAt("/")), "utf8").includes("/colors.md"), "the overview lists every page's plain text");
    assert.match(readFileSync(mdOf(pageAt("/bruhs")), "utf8"), /```tsx\n[\s\S]*BruhsSVG/);
  });

  test("every block a page renders from the guide can be read on it", () => {
    let seen = 0;
    for (const page of pages) {
      const rendered = expand(page.kind === "guide" ? page.guide : (page.renders ?? []), guide.blocks);
      const words = text(region(html(page.path), "data-page-main"));
      for (const block of rendered) {
        const sentence = firstSentence(block.markdown);
        if (!sentence) continue;
        assert.ok(words.includes(sentence), `${page.path} does not show "${sentence.slice(0, 70)}" from ${block.address}`);
        seen += 1;
      }
    }
    assert.ok(seen >= 20, `only ${seen} rendered blocks checked`);
  });

  test("/agents no longer holds the whole guide, and points at every page's plain text", () => {
    const markup = html("/agents");
    // It was 132KB when it printed the guide. What is left is the shell and a list.
    assert.doesNotMatch(markup, /Use Bruhs to build interfaces with warm dark surfaces/);
    assert.doesNotMatch(markup, /Reserve persimmon for primary actions and focus/);
    const main = region(markup, "data-page-main");
    for (const page of pages.filter((entry) => entry.guide.length)) assert.ok(main.includes(`href="${page.path}.md"`), page.path);
    assert.match(main, /href="\/llms\.txt"/);
    assert.match(main, /\sdata-copy-url="\/llms\.txt"/);
  });

  test("/changelog has a section for every version", () => {
    const versions = [...changelog.matchAll(/^## (\d+\.\d+\.\d+)/gm)].map((match) => match[1]);
    assert.ok(versions.includes("0.5.0"));
    assert.deepEqual(headings(region(html("/changelog"), "data-page-main")).map((heading) => heading.id), versions);
  });

  test("the contents column offers a page's plain text", () => {
    const markup = html("/colors");
    assert.match(markup, /\sdata-copy-url="\/colors\.md"/);
    assert.match(markup, /<a\b[^>]*href="\/colors\.md"/);
  });

  test("nothing of the old layout is left", () => {
    for (const gone of ["layouts/BaseLayout.astro", "components/Sidebar.astro", "components/CopiedOverlay.astro", "components/ColorCard.astro", "components/NeutralColorRow.astro", "components/FontSample.astro", "components/TypographyScale.astro", "components/CopyLLMsButton.tsx", "data/colors.ts", "data/typography.ts", "data/fonts.ts", "data/index.ts", "utils/theme-tokens.ts"]) {
      assert.equal(existsSync(new URL(`../src/${gone}`, import.meta.url)), false, gone);
    }
  });

  test("every page has the bar of keys, the list of keys and marked neighbours", () => {
    for (const page of pages) {
      const markup = html(page.path);
      assert.equal([...markup.matchAll(/\sdata-key-bar(?=[\s=>])/g)].length, 1, page.path);
      assert.equal([...markup.matchAll(/<dialog\b[^>]*\sdata-keys-dialog(?=[\s=>])/g)].length, 1, page.path);
      const { previous, next } = neighbours(page.path);
      if (previous) assert.match(markup, new RegExp(`<a\\b[^>]*href="${previous.path}"[^>]*rel="prev"`), page.path);
      if (next) assert.match(markup, new RegExp(`<a\\b[^>]*href="${next.path}"[^>]*rel="next"`), page.path);
    }
  });

  test("a page with a filter has something to filter, in a group arrows can move through", () => {
    for (const page of pages) {
      const markup = html(page.path);
      if (!/\sdata-filter-input(?=[\s=>])/.test(markup)) continue;
      assert.match(markup, /\sdata-rove(?=[\s=>])/, page.path);
      assert.ok([...markup.matchAll(/\sdata-filter="[^"]+"/g)].length >= 5, page.path);
    }
  });

  test("every page has one search dialog and a button that opens it", () => {
    for (const page of pages) {
      const markup = html(page.path);
      assert.equal([...markup.matchAll(/<dialog\b[^>]*\sdata-search-dialog(?=[\s=>])/g)].length, 1, page.path);
      assert.ok([...markup.matchAll(/<button\b[^>]*\sdata-open-search(?=[\s=>])/g)].length >= 1, page.path);
      assert.doesNotMatch(markup, /search\.json/, `${page.path} names the search file before it is asked for`);
    }
  });

  test("the search is the theme's palette, and asks the theme's script for Command K", () => {
    const search = region(html("/colors"), "data-search-dialog");
    const open = search.match(/^<dialog\b[^>]*>/)[0];
    assert.deepEqual(attribute(open, "class").split(" "), ["dialog", "palette"]);
    assert.equal(attribute(open, "data-hotkey"), "k");
    // The site draws its own rows, from its own index.
    assert.doesNotMatch(open, /\sdata-filter(?=[\s=>])/);
    for (const part of ['<div class="palette-field">', 'id="search-results"', 'class="palette-keys"']) assert.ok(search.includes(part), part);
    const list = search.match(/<div\b[^>]*\sid="search-results"[^>]*>/)[0];
    assert.deepEqual([attribute(list, "class"), attribute(list, "role")], ["palette-list", "listbox"]);
    const status = search.match(/<div\b[^>]*\sdata-search-status(?=[\s=>])[^>]*>/)[0];
    assert.ok(attribute(status, "class").split(" ").includes("palette-status"));
    // No row class of the site's own is left, with a height for a finger written by hand.
    const script = read("../src/scripts/search.ts");
    assert.doesNotMatch(script, /pointer-coarse:min-h-11/);
    assert.match(script, /"menu-item/);
  });

  test("every search result lands on a real element", () => {
    const index = JSON.parse(readFileSync(new URL("search.json", OUT), "utf8"));
    const ids = new Map();
    for (const record of index) {
      const [path, anchor] = record.u.split("#");
      const page = pages.find((entry) => entry.path === path);
      assert.ok(page, `${record.n} points at ${path}`);
      if (!anchor) continue;
      if (!ids.has(path)) ids.set(path, new Set([...html(path).matchAll(/\sid="([^"]+)"/g)].map((match) => decode(match[1]))));
      assert.ok(ids.get(path).has(anchor), `${record.k} ${record.n} points at ${record.u}, which has no such id`);
    }
  });

  test("every page has a dock that names it and a sheet that lists every page", () => {
    const everywhere = pages.map((entry) => entry.path);
    for (const page of pages) {
      const markup = html(page.path);
      const dock = region(markup, "data-dock");
      assert.ok(text(dock).includes(page.name), `${page.path}: the dock doesn't name the page`);
      const sheet = region(markup, "data-pages-sheet");
      assert.match(sheet, /^<dialog\b/, page.path);
      const listed = links(region(sheet, 'data-sheet-panel="pages"')).map((link) => link.href);
      assert.deepEqual(listed, everywhere, page.path);
      assert.match(sheet, /\sdata-set-theme="light"/, `${page.path}: the sheet has no theme switch`);
      assert.match(sheet, /\sdata-toggle-contrast(?=[\s=>])/, `${page.path}: the sheet has no contrast toggle`);
    }
  });

  test("the sheet's second tab lists a page's sections, where it has two or more", () => {
    const sheet = region(html("/colors"), "data-pages-sheet");
    assert.deepEqual(links(region(sheet, 'data-sheet-panel="sections"')).map((link) => link.href).slice(0, 3), ["#accents", "#lychee", "#persimmon"]);
    // A page with one section has the tab too, for its plain text, and no list of sections in it.
    const lone = region(region(html("/writing"), "data-pages-sheet"), 'data-sheet-panel="sections"');
    assert.deepEqual(links(lone).map((link) => link.href), ["/writing.md"]);
    assert.match(lone, /\sdata-copy-url="\/writing\.md"/);
  });

  test("with script off the dock still leads to every page", () => {
    for (const path of ["/", "/colors", "/writing"]) {
      const markup = html(path);
      const first = region(markup, "data-dock").match(/<(a|button)\b[^>]*>/);
      assert.equal(first[1], "a", path);
      assert.equal(attribute(first[0], "href"), "#pages", path);
      const all = links(region(markup, 'id="pages"')).map((link) => link.href);
      assert.deepEqual(all, pages.map((entry) => entry.path), path);
    }
  });

  test("nothing but the dock is fixed below the header's breakpoint", () => {
    // The header, the key bar and the sticky toolbar belong to wide windows: each is switched on from lg.
    const markup = html("/colors");
    assert.match(markup, /<header\b[^>]*\sdata-header\b[^>]*class="[^"]*\bhidden\b[^"]*\blg:block\b/);
    assert.match(markup, /<aside\b[^>]*\sdata-key-bar\b[^>]*class="[^"]*\bhidden\b/);
    assert.match(markup, /<nav\b[^>]*\sdata-dock\b[^>]*class="[^"]*\blg:hidden\b/);
  });

  const stylesheets = () => readdirSync(new URL("_astro/", OUT)).filter((name) => name.endsWith(".css")).map((name) => readFileSync(new URL(`_astro/${name}`, OUT), "utf8")).join("\n");

  test("on a phone the brand sits in a header of its own, with targets a thumb can hit", () => {
    // The wide header is hidden below lg, which left the brand outside every landmark.
    for (const path of ["/", "/colors", "/writing"]) {
      const brand = region(html(path), "data-phone-header");
      assert.match(brand, /^<header\b[^>]*class="[^"]*\blg:hidden\b/, path);
      const [home, version] = [...brand.matchAll(/<a\b[^>]*>/g)].map(([tag]) => ({ href: attribute(tag, "href"), classes: attribute(tag, "class").split(" ") }));
      assert.equal(home.href, "/", path);
      assert.ok(home.classes.includes("min-h-11"), `${path}: the brand is shorter than 44px`);
      assert.equal(version.href, "/changelog", path);
      assert.ok(version.classes.includes("min-h-11") && version.classes.includes("min-w-11"), `${path}: the version is smaller than 44px`);
    }
  });

  test("a page's complementary regions are told apart by name, and nothing on show sits outside a region", () => {
    // Two unnamed asides read as the same region twice. The sidebar is a navigation already. The key bar is fixed
    // to the foot of the window, outside the page's main region, so it is a region of its own.
    for (const path of ["/", "/colors", "/agents"]) {
      const asides = [...html(path).matchAll(/<aside\b[^>]*>/g)].map(([tag]) => attribute(tag, "aria-label"));
      assert.deepEqual(asides, ["This page", "Keys for this page"], path);
      assert.match(html(path), /<aside\b[^>]*\sdata-key-bar\b/, path);
    }
  });

  test("the dock's pickers are named by what they hold", () => {
    // A name that leaves out the words on show fails anyone who speaks to their phone: "tap Class" finds nothing.
    const dock = region(html("/colors"), "data-dock");
    const pagesLink = dock.match(/<a\b[^>]*\sdata-open-pages\b[\s\S]*?<\/a>/)[0];
    assert.equal(text(pagesLink), "Page: Colors");
    const formats = dock.match(/<button\b[^>]*\sdata-open-formats\b[\s\S]*?<\/button>/)[0];
    assert.equal(attribute(formats.match(/<button\b[^>]*>/)[0], "aria-label"), undefined);
    assert.equal(text(formats), "Copy as Class");
    // The menu marks the chosen format with a check, which the script takes from here.
    assert.match(dock, /<template\b[^>]*\sdata-format-check\b[^>]*>\s*<span class="icon-check\b/);
  });

  test("without script the dock is its first part alone", () => {
    // Elsewhere a control that needs script keeps its place, so nothing moves when script arrives. In the dock that
    // place is an empty stretch of pill beside the one part that works.
    // A minifier may fold this into a list of selectors that share the declaration.
    assert.match(stylesheets(), /html:not\(\[data-js\]\) \[data-dock\] \[data-needs-script\][^{}]*\{display:none\}/);
  });

  test("what a band writes over its shades is drawn in an ink that reads there", () => {
    const markup = html("/colors");
    const band = (key) => region(markup, `aria-labelledby="${key}"`);
    // A shade's step number: the shade's own ink, at full strength.
    const shade = (key, step) => band(key).match(new RegExp(`<button\\b[^>]*\\sid="${key}-${step}"[^>]*>\\s*<span\\b[^>]*>`))[0];
    assert.match(shade("lychee", 50), /style="[^"]*color: var\(--color-lychee-950\)/);
    assert.match(shade("lychee", 500), /style="[^"]*color: black/);
    assert.match(shade("lychee", 900), /style="[^"]*color: var\(--color-lychee-50\)/);
    assert.doesNotMatch(shade("lychee", 500), /opacity-/);
    // The link sits on the last shade of its row: 500 where the band folds in two, 950 where it runs in one.
    const link = band("durian").match(/<a\b[^>]*\shref="#durian"[^>]*>/)[0];
    assert.match(attribute(link, "style"), /--on-fold: var\(--color-durian-950\); --on-row: var\(--color-durian-50\)/);
    assert.match(attribute(link, "class"), /(?:^| )text-\(--on-fold\) sm:text-\(--on-row\)(?: |$)/);
    // The use is kept over the four darkest shades, in the scale's lightest.
    const use = band("blueberry").match(/<p\b[^>]*class="[^"]*\babsolute\b[^"]*"[^>]*>/)[0];
    assert.match(attribute(use, "style"), /^color: var\(--color-blueberry-50\)$/);
    assert.match(attribute(use, "class"), /max-w-\[min\(13rem,calc\(400%\/11_-_3\.25rem\)\)\]/);
  });

  test("a meter says its value and the range it is in", () => {
    // A meter with no value is announced as nothing at all.
    let meters = 0;
    for (const page of pages) {
      for (const [tag] of html(page.path).matchAll(/<[a-z]+\b[^>]*\srole="meter"[^>]*>/g)) {
        meters += 1;
        for (const name of ["aria-valuenow", "aria-valuemin", "aria-valuemax"]) assert.ok(attribute(tag, name) !== undefined, `${page.path}: a meter has no ${name}`);
        assert.ok(attribute(tag, "aria-label"), `${page.path}: a meter has no name`);
      }
    }
    assert.ok(meters >= 1, "the Dither page shows a meter");
    // The snippet a reader copies says the same.
    assert.match(decode(html("/dither")), /class="braille-meter" role="meter" aria-label="[^"]+" aria-valuemin="0" aria-valuemax="4" aria-valuenow="2"/);
  });

  test("on every page the headings step down one level at a time", () => {
    // A heading that skips a level hides the page's outline from anyone who moves through it by headings.
    for (const page of pages) {
      const levels = [...html(page.path).matchAll(/<h([1-6])\b/g)].map((match) => Number(match[1]));
      assert.equal(levels[0], 1, `${page.path} opens with an h${levels[0]}`);
      assert.equal(levels.filter((level) => level === 1).length, 1, `${page.path} has more than one h1`);
      levels.forEach((level, at) => {
        if (at > 0) assert.ok(level <= levels[at - 1] + 1, `${page.path}: an h${level} follows an h${levels[at - 1]}`);
      });
    }
  });

  test("a block that scrolls sideways can be reached by keyboard, and one that fits adds no stop", () => {
    // A table that is its own scroller stops being a table to some browsers, so it sits in a box that scrolls.
    for (const path of ["/colors", "/responsive", "/mac"]) {
      const markup = html(path);
      const tables = [...markup.matchAll(/<table\b/g)].length;
      assert.ok(tables >= 1, `${path} has a table`);
      assert.equal([...markup.matchAll(/<div\b[^>]*\sdata-scroll="Table"[^>]*>\s*<table\b/g)].length, tables, `${path}: a table sits outside a box that scrolls`);
    }
    assert.doesNotMatch(stylesheets(), /\.prose table\{[^}]*display:block/);
    assert.match(stylesheets(), /\.prose \[data-scroll\]\{[^}]*overflow-x:auto/);
    // No code block takes a place in the Tab order by default: the script gives one to those that overflow.
    for (const page of pages) assert.doesNotMatch(html(page.path), /<pre\b[^>]*\stabindex=/, `${page.path}: a code block is a Tab stop whether or not it scrolls`);
    assert.match(region(html("/buttons"), "data-demo"), /<div\b[^>]*\sdata-scroll(?=[\s=>])[^>]*class="[^"]*\boverflow-x-auto\b/);
  });

  /** The theme's classes that size themselves for a finger. */
  const THEMED = ["btn", "input", "segmented-item", "menu-item"];

  test("a control with a class of the theme's writes no height for a finger by hand", () => {
    // The theme sizes it. A height written beside the class would grow a button that is meant to keep its look.
    let seen = 0;
    for (const page of pages) {
      for (const [, names] of html(page.path).matchAll(/\sclass="([^"]*)"/g)) {
        const list = names.split(" ");
        if (!list.some((name) => THEMED.includes(name))) continue;
        seen += 1;
        const byHand = list.filter((name) => /^pointer-coarse:(?:min-h|h|size)-/.test(name));
        assert.deepEqual(byHand, [], `${page.path}: "${names.slice(0, 90)}"`);
      }
    }
    assert.ok(seen >= 200, `only ${seen} such controls in the build`);
  });

  test("the site's own controls offer a finger a 44px target", () => {
    // Found small by measuring every control at 390px with touch. A specimen of the theme's component is not in
    // this list: it is shown at the size it ships.
    // A control with a class of the theme's leaves its size to the theme, which gives it 44px with a coarse pointer.
    // tests/browser/touch.test.mjs measures that on every page.
    const tall = (tag) => attribute(tag, "class").split(" ").some((name) => /^(?:pointer-coarse:)?(?:min-h-11|h-11|size-11)$/.test(name) || THEMED.includes(name));
    const wide = (tag) => attribute(tag, "class").split(" ").some((name) => /^(?:pointer-coarse:)?(?:min-w-11|w-11|size-11|w-full|flex-1)$/.test(name));
    const every = (path, pattern, least, check = tall) => {
      // Within the page itself: the shell around it is checked apart.
      const tags = [...region(html(path), "data-page-main").matchAll(pattern)].map(([tag]) => tag);
      assert.ok(tags.length >= least, `${path}: ${tags.length} of ${pattern}`);
      for (const tag of tags) assert.ok(check(tag), `${path}: ${tag.slice(0, 120)}`);
    };
    every("/typography", /<input\b[^>]*\sdata-type-tester\b[^>]*>/g, 1);
    every("/motion", /<button\b[^>]*\sdata-motion-play\b[^>]*>/g, 9);
    every("/motion", /<input\b[^>]*\sdata-motion-scrub\b[^>]*>/g, 4);
    every("/motion", /<button\b[^>]*\sdata-enter-play\b[^>]*>/g, 4);
    // The fold over a long demo's code, not a disclosure a demo shows. On classes, one demo is still that long.
    every("/forms", /(?<=<details class="group\/code">\s*)<summary\b[^>]*>/g, 1);
    every("/agents", /<(?:button|a)\b[^>]*class="[^"]*\bbtn\b[^"]*"[^>]*>/g, 2);
    every("/agents", /<a\b[^>]*\shref="\/[a-z]+(?:\.md)?"[^>]*class="[^"]*\bunderline\b[^"]*"[^>]*>/g, 40);
    every("/bruhs", /<button\b[^>]*aria-label="Use [A-Z][a-z]+ palette"[^>]*>/g, 8, (tag) => tall(tag) && wide(tag));
    every("/bruhs", /<button\b[^>]*class="[^"]*\bsegmented-item\b[^"]*"[^>]*>/g, 2);
    // The arrows are the 44px way to change the expression. The dots under them are a second way, at 24px.
    every("/bruhs", /<button\b[^>]*class="(?:[^"]* )?absolute(?: [^"]*)?"[^>]*aria-label="Use [A-Z][a-z]+ expression"[^>]*>/g, 2, (tag) => /(?:^| )size-11(?: |$)/.test(attribute(tag, "class")));
    const search = region(html("/colors"), "data-search-dialog");
    // Its row is the palette's field, 52px tall, which the field fills by the theme's own rule.
    assert.match(search, /<div class="palette-field">[\s\S]*?<input\b[^>]*\sdata-search-input\b/);
    assert.equal(attribute(search.match(/<input\b[^>]*\sdata-search-input\b[^>]*>/)[0], "class"), undefined, "the search field sizes itself by hand");
    const close = search.match(/<button\b[^>]*aria-label="Close search"[^>]*>/)[0];
    assert.ok(tall(close) && wide(close), "the search's close is under 44px");
  });

  test("a checkbox the site writes for itself is the theme's, in a choice, with what it is for said after its name", () => {
    let seen = 0;
    for (const page of pages) {
      for (const [tag] of html(page.path).matchAll(/<input\b[^>]*\stype="checkbox"[^>]*>/g)) {
        const names = (attribute(tag, "class") ?? "").split(" ");
        assert.ok(names.includes("checkbox") || names.includes("toggle"), `${page.path}: a checkbox the browser draws by itself: ${tag}`);
        seen += 1;
      }
    }
    assert.ok(seen >= pages.length, `only ${seen} checkboxes in the build`);
    const keys = region(html("/"), "data-keys-dialog");
    assert.match(keys, /<label class="choice[^"]*">\s*<input\b[^>]*\sdata-single-keys\b[^>]*>\s*<span>Single-key shortcuts<\/span>\s*<\/label>/);
    const help = attribute(keys.match(/<input\b[^>]*\sdata-single-keys\b[^>]*>/)[0], "aria-describedby");
    assert.ok(help, "what the switch is for is not tied to it");
    assert.match(keys, new RegExp(`<p\\b[^>]*\\sid="${help}"[^>]*>Turn them off`));
  });

  test("a size for a finger is asked for by the pointer, never taken away by the window's width", () => {
    // A tablet on its side is wide and touched. A control that is 44px tall until `lg` and 32px after is small there.
    for (const page of pages) {
      for (const [, names] of html(page.path).matchAll(/\sclass="([^"]*)"/g)) {
        const list = names.split(" ");
        if (!list.some((name) => /^(?:min-h|h|size)-1[12]$/.test(name))) continue;
        const cut = list.find((name) => /^(?:sm|md|lg|xl|2xl):(?:min-h|h|size)-(?:\d|10)(?:\.5)?$/.test(name));
        assert.equal(cut, undefined, `${page.path}: "${names.slice(0, 90)}" is cut to ${cut} on a wide window`);
      }
    }
    // The shell's own controls, on a wide touch screen.
    const header = region(html("/colors"), "data-header");
    const coarse = (tag) => attribute(tag, "class").split(" ").filter((name) => name.startsWith("pointer-coarse:"));
    assert.ok(coarse(header.match(/<a\b[^>]*\shref="\/"[^>]*>/)[0]).includes("pointer-coarse:min-h-11"));
    assert.ok(coarse(header.match(/<button\b[^>]*\sdata-open-search\b[^>]*>/)[0]).includes("pointer-coarse:h-11"));
    // Its links, its theme switch, and the toolbar's filter and formats carry a class of the theme's, which sizes
    // them by the pointer too.
    const themed = (tag) => attribute(tag, "class").split(" ").some((name) => THEMED.includes(name));
    for (const [tag] of header.matchAll(/<a\b[^>]*class="[^"]*\bbtn\b[^"]*"[^>]*>/g)) assert.ok(themed(tag));
    for (const [tag] of header.matchAll(/<button\b[^>]*\sdata-set-theme\b[^>]*>/g)) assert.ok(themed(tag), tag.slice(0, 80));
    const toolbar = region(html("/colors"), "data-toolbar");
    assert.ok(themed(toolbar.match(/<input\b[^>]*>/)[0]));
    for (const [tag] of toolbar.matchAll(/<button\b[^>]*\sdata-set-format\b[^>]*>/g)) assert.ok(themed(tag), tag.slice(0, 80));
    for (const [tag] of region(html("/roles"), "data-page-main").matchAll(/<button\b[^>]*\sdata-copy=[^>]*>/g)) assert.ok(coarse(tag).includes("pointer-coarse:min-h-11"), tag.slice(0, 80));
  });

  test("the toolbar has the whole page to stick to", () => {
    // A sticky box stays inside its parent. Inside the title's block it left the window with the title.
    for (const page of pages) {
      const main = region(html(page.path), "data-page-main");
      const at = main.search(/<div\b[^>]*\sdata-toolbar\b/);
      if (at < 0) continue;
      assert.ok(at > main.indexOf("</header>"), `${page.path}: the toolbar sits inside the page's title block`);
      assert.match(main.slice(at).match(/<div\b[^>]*>/)[0], /class="[^"]*\blg:sticky\b[^"]*\blg:top-13\b/, page.path);
    }
    // A heading reached by a link stops under the pinned toolbar, not behind it.
    assert.match(stylesheets(), /@media[^{]*64rem[^{]*\{body:has\(\[data-toolbar\]\) \[data-heading\]\{scroll-margin-top:calc\(var\(--spacing\) ?\* ?32\)/);
  });

  test("a drawing of a control is a picture, with nothing in it to press", () => {
    // Elevation shows the glow around a button's shape. A real button there is a Tab stop that does nothing.
    const bloom = region(html("/elevation"), 'aria-labelledby="bloom-name"');
    assert.doesNotMatch(bloom, /<button\b/);
    assert.match(bloom, /<div\b[^>]*\srole="img"[^>]*\saria-label="[^"]+"/);
  });

  test("a row of tokens says which value is which, where its columns have no headings", () => {
    // Below md a row stacks its cells and the headings are gone, which left a role's dark and light values as two
    // unnamed lines. The headings were never part of a row's name either, so a screen reader had the same gap.
    const row = region(html("/roles"), 'id="canvas"');
    assert.equal(text(row), "canvas Dark longan-950 Light longan-50 The page");
    const labels = [...row.matchAll(/<span\b[^>]*class="([^"]*)"[^>]*>(Dark|Light)<\/span>/g)];
    assert.equal(labels.length, 2);
    for (const [, names] of labels) assert.ok(names.split(" ").includes("md:sr-only"), "a label is shown beside its heading");
    assert.equal(text(region(html("/radius"), 'id="rounded-grape"')).startsWith("rounded-grape Size "), true);
    // A value is never cut short: a mix of two shades wraps onto a second line where its column is narrow.
    const mixed = region(html("/roles"), 'id="surface-floating"');
    assert.match(text(mixed), /longan-800 \+ longan-700/);
    const value = mixed.match(/<span\b[^>]*class="([^"]*)"[^>]*>longan-800 \+ longan-700<\/span>/)[1].split(" ");
    assert.ok(!value.includes("truncate"), "the value is shortened with an ellipsis where it doesn't fit");
  });

  test("with very large text the page still fits its window's width", () => {
    // The two links at a page's foot go one above the other when they can't sit side by side, and a name too long
    // for its line, such as a path, breaks instead of widening the page.
    const foot = region(html("/writing"), "data-neighbours").match(/<nav\b[^>]*>/)[0];
    assert.ok(attribute(foot, "class").split(" ").includes("flex-wrap"));
    assert.match(stylesheets(), /\.prose\{[^}]*overflow-wrap:break-word/);
    // A heading lets its link drop to the next line, and breaks a word that is wider than the window by itself.
    const main = region(html("/colors"), "data-page-main");
    for (const [tag] of main.matchAll(/<h[23]\b[^>]*\sdata-heading(?=[\s=>])[^>]*class="[^"]*\bgroup\/heading\b[^"]*"[^>]*>/g)) {
      const names = attribute(tag, "class").split(" ");
      assert.ok(names.includes("flex-wrap") && names.includes("wrap-anywhere"), tag.slice(0, 90));
    }
    assert.ok(attribute(main.match(/<h1\b[^>]*>/)[0], "class").split(" ").includes("wrap-anywhere"));
    // A tile's drawing is cut at the tile's edge, and a tile's words give way to its arrow.
    const home = region(html("/"), "data-page-main");
    const drawings = [...home.matchAll(/<span\b[^>]*class="([^"]*)"[^>]*aria-hidden="true"[^>]*>/g)].map((match) => match[1].split(" ")).filter((names) => names.includes("h-8"));
    assert.ok(drawings.length >= 15);
    for (const names of drawings) assert.ok(names.includes("overflow-x-clip"), names.join(" "));
    assert.match(home, /<a\b[^>]*\shref="\/start"[^>]*>\s*<span class="min-w-0 wrap-anywhere">/);
  });

  test("in forced colors a page still shows what it is about", () => {
    // Forced colors replace every background with the system's. Where the color or the shape is the subject, the
    // page keeps it: a swatch keeps its color, and a shape drawn with a fill gets an outline or a system color.
    const has = (tag, name) => attribute(tag, "class").split(" ").includes(name);
    const colors = html("/colors");
    const band = region(colors, 'aria-labelledby="lychee"');
    assert.ok(has(band.match(/<section\b[^>]*>/)[0], "forced-color-adjust-none"), "a band loses its shades");
    // What sits under the band is words, and follows the system again.
    assert.ok(has(band.match(/<div\b[^>]*\sdata-shade-panel\b[^>]*>/)[0], "forced-color-adjust-auto"));
    assert.ok(has(band.match(/<p\b[^>]*class="[^"]*\bsm:hidden\b[^"]*"[^>]*>/)[0], "forced-color-adjust-auto"));
    for (const [tag] of region(colors, "data-shade-template").matchAll(/<span\b[^>]*\sdata-theme="(?:dark|light)"[^>]*>/g)) assert.ok(has(tag, "forced-color-adjust-none"), "a shade's sample as text loses its color");
    const chips = [...region(html("/roles"), 'id="canvas"').matchAll(/<span\b[^>]*\sdata-theme="(?:dark|light)"[^>]*>/g)];
    assert.equal(chips.length, 2);
    for (const [tag] of chips) assert.ok(has(tag, "forced-color-adjust-none"), "a role's swatch loses its color");
    const shapes = [...region(html("/radius"), 'aria-labelledby="scale-name"').matchAll(/<div\b[^>]*class="[^"]*\baspect-square\b[^"]*"[^>]*>/g)];
    assert.equal(shapes.length, 6);
    for (const [tag] of shapes) assert.ok(has(tag, "forced-colors:outline"), "a corner's shape has nothing to show it");
    const bars = [...html("/spacing").matchAll(/<span\b[^>]*class="[^"]*\bbg-accent-soft\b[^"]*"[^>]*style="width: \d+px"[^>]*>/g)];
    assert.ok(bars.length >= 5);
    for (const [tag] of bars) assert.ok(has(tag, "forced-colors:bg-[CanvasText]"), "a spacing bar has nothing to show it");
    for (const [tag] of html("/motion").matchAll(/<span\b[^>]*\sdata-motion-dot\b[^>]*>/g)) assert.ok(has(tag, "forced-colors:bg-[Highlight]"), "the moving dot can't be seen");
    assert.ok(has(region(html("/elevation"), 'aria-labelledby="bloom-name"').match(/<div\b[^>]*\srole="img"[^>]*>/)[0], "forced-color-adjust-none"));
    const drawings = [...region(html("/"), "data-page-main").matchAll(/<span\b[^>]*class="([^"]*)"[^>]*aria-hidden="true"[^>]*>/g)].map((match) => match[1].split(" ")).filter((names) => names.includes("h-8"));
    for (const names of drawings) assert.ok(names.includes("forced-color-adjust-none"), "a tile's drawing is blank");
  });

  test("the page has its place before the column after it arrives", () => {
    // On a slow connection the markup comes in pieces. In a flex row the page took the contents' room until the
    // contents arrived, then gave it back, and every line of the title and lead wrapped again.
    const markup = html("/colors");
    const columns = markup.match(/<div\b[^>]*class="([^"]*)"[^>]*>\s*(?:<!--[\s\S]*?-->\s*)?<div\b[^>]*>\s*<div\b[^>]*\sdata-sidebar-column\b/)[1].split(" ");
    assert.ok(columns.includes("lg:grid"), columns.join(" "));
    assert.ok(columns.includes("lg:grid-cols-[--spacing(58)_minmax(0,1fr)]") && columns.includes("xl:grid-cols-[--spacing(58)_minmax(0,1fr)_--spacing(56)]"), columns.join(" "));
    assert.ok(!attribute(markup.match(/<main\b[^>]*>/)[0], "class").split(" ").includes("flex-1"));
  });

  test("an id names one thing on its page", () => {
    // A link to #accent can only land on one of two things with that id, and a label can only name one.
    for (const page of pages) {
      const seen = new Set();
      const twice = new Set();
      // A template's contents are copied in by script, one copy at a time, and are not part of the page until then.
      for (const [, id] of html(page.path).replace(/<template\b[\s\S]*?<\/template>/g, "").matchAll(/\sid="([^"]+)"/g)) (seen.has(id) ? twice : seen).add(id);
      assert.deepEqual([...twice], [], `${page.path} uses an id twice`);
    }
  });

  test("a layer is a row that copies, like every other token", () => {
    const row = region(html("/overlays"), 'id="z-popover"');
    assert.match(row, /^<button\b[^>]*\sdata-copy="/);
    assert.equal(JSON.parse(decode(attribute(row.match(/<button\b[^>]*>/)[0], "data-copy"))).variable, "var(--z-popover)");
    assert.equal([...region(html("/overlays"), 'aria-labelledby="layers-name"').matchAll(/<button\b[^>]*\sdata-copy=/g)].length, 7);
  });

  test("where the contents column is not shown, what it holds is still on the page", () => {
    // From lg to xl that is a fold under the lead: every section, each one's parts, and the page's plain text.
    const fold = region(html("/colors"), "data-contents-inline");
    const inFold = links(fold).map((link) => link.href);
    assert.deepEqual(inFold.slice(0, 3), ["#accents", "#lychee", "#persimmon"]);
    assert.ok(inFold.includes("/colors.md"));
    assert.match(fold, /\sdata-copy-url="\/colors\.md"/);
    // A page with one section has no fold, and still has its plain text there.
    const main = region(html("/writing"), "data-page-main");
    assert.doesNotMatch(main, /data-contents-inline/);
    assert.match(main, /<div\b[^>]*class="[^"]*\blg:flex\b[^"]*\bxl:hidden\b[^"]*"[^>]*>\s*<button\b[^>]*\sdata-copy-url="\/writing\.md"/);
  });

  test("the sidebar marks its page by aria-current alone, and a script moves the mark", () => {
    // The router keeps the sidebar in place between pages, which keeps its scroll. A mark made of classes on one
    // link would stay on the page just left.
    const sidebar = region(html("/colors"), "data-sidebar");
    const classes = [...sidebar.matchAll(/<a\b[^>]*>/g)].map(([tag]) => attribute(tag, "class"));
    assert.equal(classes.length, pages.filter((page) => page.group !== "Header").length);
    assert.equal(new Set(classes).size, 1, "the current link carries classes of its own");
    assert.match(stylesheets(), /\[data-sidebar\] a\[aria-current=["']?page["']?\]/);
  });

  test("on a narrow phone the dock's two pickers keep their words and drop their pictures", () => {
    // Under 390px a long page name and a long format don't both fit beside two icons. Words say more than pictures.
    const dock = region(html("/typography"), "data-dock");
    const narrow = [...dock.matchAll(/<span\b[^>]*\sclass="(icon-[^"]*)"/g)].map((match) => match[1]).filter((names) => names.split(" ").includes("max-[24.375rem]:hidden"));
    assert.equal(narrow.length, 2, "the list icon and the copy icon each give way");
    assert.match(stylesheets(), /@media[^{]*24\.375rem[^{]*\{[^{}]*\.max-\\\[24\\\.375rem\\\]\\:hidden\{display:none/);
    // The search button is only a picture, so it keeps it.
    assert.doesNotMatch(dock.match(/<button\b[^>]*\sdata-open-search\b[\s\S]*?<\/button>/)[0], /24\.375rem/);
  });

  test("a change of theme or contrast lands in one frame, with nothing fading behind the rest", () => {
    // The canvas has no transition and a card has one, so without this a switch shows two pages for a moment.
    assert.match(stylesheets(), /\[data-switching\][^{}]*\{[^{}]*transition:none\s*!important/);
  });

  test("the stylesheet holds every color of the palette, since the pages draw them by variable", () => {
    // Tailwind leaves out a theme variable no class uses. A shade drawn with var(--color-x) would then have no fill.
    const file = JSON.parse(read("../../../packages/ui/src/lib/tokens.json"));
    const sheets = stylesheets();
    const missing = Object.keys(file.colors).filter((name) => !sheets.includes(`--color-${name}:`));
    assert.deepEqual(missing, []);
  });

  const SITE = "https://design.bruhs.dev";
  const meta = (markup, key) => markup.match(new RegExp(`<meta\\b[^>]*(?:name|property)="${key}"[^>]*>`))?.[0];

  test("/mac covers the Swift package, its tokens and rules, its symbols and React Native, from the guide", () => {
    assert.deepEqual(headings(html("/mac")).map((heading) => heading.id), ["the-swift-package", "tokens", "rules", "symbols", "react-native"]);
    assert.match(html("/mac"), /<h1\b[^>]*>Native apps<\/h1>/);
  });

  test("/bruhs has the showcase, the sizes and the guide's brand assets, each size drawn from a file the command writes", () => {
    const page = html("/bruhs");
    assert.deepEqual(headings(page).map((heading) => heading.id), ["expressions-and-palettes", "sizes", "pieces", "files-for-an-app", "rules"]);
    const sizes = region(page, "data-sizes");
    const drawn = [...sizes.matchAll(/<img\b[^>]*>/g)].map(([tag]) => [attribute(tag, "src"), attribute(tag, "width")]);
    assert.deepEqual(drawn, [["/bruhs/original-small.svg", "16"], ["/bruhs/original-small.svg", "20"], ["/bruhs/original-small.svg", "32"], ["/bruhs/original-small.svg", "64"], ["/bruhs/original.svg", "128"], ["/apple-touch-icon.png", "90"]]);
    for (const [src] of drawn) assert.ok(existsSync(new URL(src.slice(1), OUT)), `${src} is not in the build`);
  });

  test("every page links the brand files in the guide's order, and draws its own Bruh in the small cut", () => {
    for (const path of [...MOVED, "/404"]) {
      const page = path === "/404" ? readFileSync(new URL("404.html", OUT), "utf8") : html(path);
      const head = page.slice(0, page.indexOf("</head>"));
      const links = [...head.matchAll(/<link\b[^>]*\srel="(icon|apple-touch-icon|manifest)"[^>]*>/g)].map(([tag, rel]) => [rel, attribute(tag, "href"), attribute(tag, "sizes") ?? attribute(tag, "type") ?? ""]);
      assert.deepEqual(links, [
        ["icon", "/favicon.ico", "32x32"],
        ["icon", "/favicon.svg", "image/svg+xml"],
        ["apple-touch-icon", "/apple-touch-icon.png", ""],
        ["manifest", "/manifest.webmanifest", ""],
      ], path);
    }
    const logo = region(html("/colors"), "data-header").match(/<svg\b[\s\S]*?<\/svg>/)[0];
    assert.deepEqual([...logo.matchAll(/<ellipse\b[^>]*>/g)].map(([tag]) => Number(attribute(tag, "ry"))), [20, 20, 20]);
  });

  test("a missing address has a page of its own that no search engine keeps, with one way on and no plain text", () => {
    const page = readFileSync(new URL("404.html", OUT), "utf8");
    assert.match(page, /<title>Page not found \| Bruhs<\/title>/);
    assert.match(page, /<meta name="robots" content="noindex"/);
    assert.doesNotMatch(page, /rel="canonical"|og:url|og:image|type="text\/markdown"|View as Markdown|Copy for an agent/);
    const found = region(page, "data-not-found");
    assert.equal(text(found.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/)[0]), "This page doesn't exist");
    // Before script finds the page it meant, the one way on is the overview.
    const actions = [...found.matchAll(/<a\b[^>]*class="[^"]*\bbtn\b[^"]*"[^>]*>([\s\S]*?)<\/a>/g)];
    assert.deepEqual(actions.map(([tag, words]) => [attribute(tag, "href"), text(words)]), [["/", "Go to the overview"]]);
    // What the script reads to find it: every page's address and name, and nothing it has to fetch.
    const list = JSON.parse(decode(attribute(found.match(/^<[^>]*>/)[0], "data-pages")));
    assert.deepEqual(list, pages.map((entry) => [entry.path, entry.name]));
  });

  test("every page has a description, a canonical address and what a shared link needs", () => {
    for (const page of pages) {
      const markup = html(page.path);
      const title = page.kind === "home" ? "Bruhs" : `${page.name} | Bruhs`;
      assert.equal(decode(attribute(meta(markup, "description"), "content")), `${page.line}.`, page.path);
      assert.equal(attribute(markup.match(/<link\b[^>]*rel="canonical"[^>]*>/)[0], "href"), `${SITE}${page.path}`, page.path);
      assert.equal(decode(attribute(meta(markup, "og:title"), "content")), title, page.path);
      assert.equal(decode(attribute(meta(markup, "og:description"), "content")), `${page.line}.`, page.path);
      assert.equal(attribute(meta(markup, "og:type"), "content"), "website", page.path);
      assert.equal(attribute(meta(markup, "og:url"), "content"), `${SITE}${page.path}`, page.path);
      assert.equal(attribute(meta(markup, "twitter:card"), "content"), "summary_large_image", page.path);
      const image = attribute(meta(markup, "og:image"), "content");
      assert.ok(image.startsWith(`${SITE}/og/`), page.path);
      assert.ok(existsSync(new URL(image.slice(SITE.length + 1), OUT)), `${page.path}: ${image} is not in the build`);
    }
  });

  test("every card is a 1200 by 630 PNG under 150KB", () => {
    for (const page of pages) {
      const file = new URL(`og/${page.path === "/" ? "index" : page.path.slice(1)}.png`, OUT);
      const bytes = readFileSync(file);
      // A PNG opens with its signature, then the header chunk: width and height at bytes 16 and 20.
      assert.equal(bytes.subarray(1, 4).toString("latin1"), "PNG", page.path);
      assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1200, 630], page.path);
      assert.ok(bytes.length < 150_000, `${page.path}: ${bytes.length} bytes`);
      assert.ok(bytes.length > 4_000, `${page.path}: ${bytes.length} bytes is too small to hold a drawn card`);
    }
  });

  /** Every script a page loads without being asked: the ones its HTML names, and what those import, once each. */
  function scriptsOf(markup) {
    const seen = new Map();
    const follow = (address) => {
      if (seen.has(address)) return;
      const source = readFileSync(new URL(address.replace(/^\//, ""), OUT), "utf8");
      seen.set(address, source);
      // Static imports only: a dynamic import() is fetched when its code runs, which is the point of one.
      for (const [, relative] of source.matchAll(/(?:from|import)\s*"(\.{1,2}\/[^"]+\.js)"/g)) follow(new URL(relative, `file://${address}`).pathname);
    };
    for (const [, address] of markup.matchAll(/<script\b[^>]*\ssrc="(\/_astro\/[^"]+)"/g)) follow(address);
    const inline = [...markup.matchAll(/<script\b(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]).join("\n");
    return { files: seen, inline };
  }

  test("a page that is not a tool ships under 30KB of script, compressed", () => {
    const sizes = [];
    for (const page of pages) {
      if (page.path === "/bruhs") continue;
      const { files, inline } = scriptsOf(html(page.path));
      const total = [...files.values(), inline].reduce((sum, source) => sum + gzipSync(source).length, 0);
      sizes.push(`${page.path} ${total}`);
      assert.ok(total < 30_000, `${page.path} ships ${total} bytes of script, compressed`);
    }
    assert.ok(sizes.length >= 26);
  });

  test("only the logo page loads a framework", () => {
    for (const page of pages) {
      const islands = [...html(page.path).matchAll(/<astro-island\b/g)].length;
      if (page.path === "/bruhs") assert.ok(islands >= 1, "the logo's showcase is an island");
      else assert.equal(islands, 0, `${page.path} has ${islands} islands`);
      if (page.path === "/bruhs") continue;
      for (const [address, source] of scriptsOf(html(page.path)).files) assert.doesNotMatch(source, /react-dom|__SECRET_INTERNALS|createRoot/, `${page.path} loads React through ${address}`);
    }
  });

  test("a demo's code is its markup", () => {
    let seen = 0;
    for (const path of MOVED) {
      for (const demo of demos(html(path))) {
        assert.equal(squash(demo.code), squash(demo.rendered), path);
        seen += 1;
      }
    }
    assert.ok(seen >= 12, `only ${seen} demos in the build`);
  });

  test("no demo is held in dark, and none says it only works there", () => {
    // Every recipe that was tuned for dark is a class now, and follows the theme.
    for (const path of MOVED) {
      for (const demo of demos(html(path))) {
        assert.doesNotMatch(demo.open, /\sdata-theme="dark"/, `${path}: ${squash(demo.code).slice(0, 60)}`);
        assert.equal(demo.note, false, `${path}: a demo still says it is dark-only`);
      }
    }
  });

  test("a demo can carry one line about what it shows", () => {
    // The level meter's two columns are told apart by that line alone.
    const meter = demos(html("/dither")).find((demo) => demo.code.includes("braille-meter"));
    assert.ok(meter, "the Dither page has no level meter");
    assert.match(region(html("/dither"), "data-demo"), /<p\b[^>]*>Microphone on the left, system audio on the right\.<\/p>/);
  });

  test("/forms draws every control with its class, in the order the guide has them", () => {
    const markup = html("/forms");
    assert.deepEqual(headings(markup).map((heading) => heading.id), ["field", "text-input", "select", "checkbox", "radio", "toggle", "segmented-control", "rules"]);
    const all = demos(markup).map((demo) => demo.code).join("\n");
    for (const text of ['class="field"', 'class="field-help"', 'class="field-error"', 'class="input input-sm', '<span class="select">', '<span class="select select-sm">', 'class="checkbox"', 'class="radio"', 'role="switch"', 'class="toggle"', 'class="choice"', "data-indeterminate"]) assert.ok(all.includes(text), text);
    assert.equal(FRUIT.test(all), false, "a form demo names a raw color");
    assert.doesNotMatch(all, /<svg/, "a form demo still draws its own mark");
  });

  test("a demo that follows the theme holds no raw color", () => {
    for (const path of MOVED) {
      for (const demo of demos(html(path))) {
        if (/\sdata-theme="dark"/.test(demo.open)) continue;
        assert.doesNotMatch(demo.code, FRUIT, `${path}: ${squash(demo.code).slice(0, 80)}`);
      }
    }
  });

  for (const path of MOVED) {
    const page = pageAt(path);
    const sections = outline(page);
    const ids = sections.flatMap((entry) => [entry.id, ...(entry.children ?? []).map((child) => child.id)]);

    test(`${path} is in the shell, named as the list names it`, () => {
      const markup = html(path);
      assert.match(markup, /<body\b[^>]*\sdata-shell(?=[\s=>])/);
      const titles = [...markup.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((match) => text(match[1]));
      assert.deepEqual(titles, [page.kind === "home" ? "Bruhs" : page.name]);
      assert.equal(text(markup.match(/<title>([\s\S]*?)<\/title>/)[1]), page.kind === "home" ? "Bruhs" : `${page.name} | Bruhs`);
    });

    test(`${path} starts with a link that skips to its content`, () => {
      const markup = html(path);
      const first = markup.slice(markup.search(/<body\b/)).match(/<a\b[^>]*>([\s\S]*?)<\/a>/);
      assert.equal(attribute(first[0], "href"), "#content");
      assert.equal(text(first[1]), "Skip to content");
      assert.match(markup, /<main\b[^>]*\sid="content"/);
    });

    test(`${path} links every page from its sidebar, in order, and marks itself`, () => {
      const sidebar = links(region(html(path), "data-sidebar"));
      const expected = GROUPS.flatMap((group) => pages.filter((entry) => entry.group === group).map((entry) => entry.path));
      assert.deepEqual(sidebar.map((link) => link.href), expected);
      assert.deepEqual(sidebar.filter((link) => link.current === "page").map((link) => link.href), page.group === "Header" ? [] : [page.path]);
    });

    test(`${path} renders exactly its outline`, () => {
      const found = headings(region(html(path), "data-page-main"));
      assert.deepEqual(found.map((heading) => heading.id), ids);
      const levels = Object.fromEntries(sections.flatMap((entry) => [[entry.id, 2], ...(entry.children ?? []).map((child) => [child.id, 3])]));
      for (const heading of found) assert.equal(heading.level, levels[heading.id], heading.id);
    });

    test(`${path} lists its sections when it has two or more`, () => {
      const markup = html(path);
      if (sections.length < 2) return assert.doesNotMatch(markup, /\sdata-contents(?=[\s=>])/);
      const listed = links(region(markup, "data-contents")).map((link) => link.href).filter((href) => href?.startsWith("#"));
      assert.deepEqual(listed, ids.map((id) => `#${id}`));
    });

    test(`${path} links each heading to itself`, () => {
      const main = region(html(path), "data-page-main");
      const hrefs = new Set(links(main).map((link) => link.href));
      for (const id of ids) assert.ok(hrefs.has(`#${id}`), `no link to #${id}`);
    });

    test(`${path} has previous and next as the list says`, () => {
      const main = region(html(path), "data-page-main");
      const { previous, next } = neighbours(path);
      if (!previous && !next) return assert.doesNotMatch(main, /\sdata-neighbours(?=[\s=>])/);
      const found = links(region(main, "data-neighbours")).map((link) => link.href);
      assert.deepEqual(found, [previous?.path, next?.path].filter(Boolean));
    });
  }
});

describe("the site's own icons", () => {
  const stylesheets = () => readdirSync(new URL("_astro/", OUT)).filter((name) => name.endsWith(".css")).map((name) => readFileSync(new URL(`_astro/${name}`, OUT), "utf8")).join("\n");
  /** Every source file of the site that can hold markup or data. */
  function sources(folder = new URL("../src/", import.meta.url)) {
    return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      const url = new URL(entry.name + (entry.isDirectory() ? "/" : ""), folder);
      return entry.isDirectory() ? sources(url) : /\.(astro|ts|tsx)$/.test(entry.name) ? [url] : [];
    });
  }

  test("are the theme's classes: the site keeps no icon component and no drawings of its own", () => {
    assert.ok(!existsSync(new URL("../src/components/Icon.astro", import.meta.url)), "src/components/Icon.astro is back");
    for (const file of sources()) {
      const source = readFileSync(file, "utf8");
      assert.ok(!source.includes("components/Icon.astro"), `${file.pathname} imports the icon component`);
      // Phosphor draws on a 256 grid. Its path data belongs to the theme's table, not to a file here.
      assert.ok(!/viewBox="0 0 256 256"|bold: \["M/.test(source), `${file.pathname} holds an icon's drawing`);
    }
  });

  test("are classes in every demo too: no page pastes a drawing from another set", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
    // An icon's box is 16, 20 or 24. A demo that drew one as an inline SVG pasted its path data in, and so did the code
    // printed under it. A control's own small marks, a select's chevron and a checkbox's tick, are drawn to fit and stay.
    for (const path of MOVED) {
      assert.doesNotMatch(html(path), /<svg\b[^>]*viewBox="0 0 (?:16 16|20 20|24 24)"/, `${path} draws an icon as an inline SVG`);
      assert.doesNotMatch(html(path), /viewBox=(?:&quot;|&#34;)0 0 (?:16 16|20 20|24 24)(?:&quot;|&#34;)/, `${path} prints an inline SVG icon as code to copy`);
    }
    for (const file of sources()) assert.doesNotMatch(readFileSync(file, "utf8"), /viewBox="0 0 (?:16 16|20 20|24 24)"/, `${file.pathname} holds an inline SVG icon`);
  });

  test("are the only icons in the site's CSS: a class a test file names writes no rule", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
    // Tailwind writes a rule for every class it reads. It must read the site, not the tests of the site, which name
    // icons the site never shows.
    const NAMED = /(?<![\w/.<-])icon-([a-z0-9]+(?:-[a-z0-9]+)*(?:\/(?:20|24))?)(?![\w-])/g;
    const named = new Set(sources().flatMap((file) => [...readFileSync(file, "utf8").matchAll(NAMED)].map((match) => match[1])));
    const written = new Set([...stylesheets().matchAll(/\.icon-([a-z0-9-]+(?:\\\/\d+)?)(?=[{:,\s])/g)].map((match) => match[1].replace("\\/", "/")));
    assert.ok(written.size >= 20, `only ${written.size} icons were found in the site's CSS`);
    for (const name of written) assert.ok(named.has(name), `the site's CSS holds icon-${name}, which nothing under src names`);
  });

  test("on a page are each in the site's CSS: a class put together from parts writes no rule", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
    // Tailwind writes a rule for a class it reads whole. `icon-${name}` in a page's script is no class to it, and the
    // icon then takes no room and draws nothing: two rows of the Tables page once had none.
    const written = new Set([...stylesheets().matchAll(/\.icon-([a-z0-9-]+(?:\\\/\d+)?)(?=[{:,\s])/g)].map((match) => match[1].replace("\\/", "/")));
    let drawn = 0;
    for (const path of MOVED) {
      for (const [, list] of html(path).matchAll(/<[a-z][^>]*\sclass="([^"]*)"/g)) {
        for (const name of list.split(/\s+/).filter((token) => /^icon-[a-z0-9-]+(?:\/(?:20|24))?$/.test(token))) {
          drawn += 1;
          assert.ok(written.has(name.slice("icon-".length)), `${path} draws ${name}, which the site's CSS does not hold`);
        }
      }
    }
    assert.ok(drawn >= 200, `only ${drawn} icons were found on the pages`);
  });

  test("drawn from the table take everything the theme's class declares", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
    // The Icons page and search draw an icon from the table with a rule of the site's own, [data-draw], since no class
    // can be written out for every icon. It once lacked the alignment the class has, and an icon sat high in its row.
    /** Every property a selector is given, anywhere in a stylesheet: in its own rule, a layer or a media query. */
    const declared = (css, selector) => {
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const blocks = [...css.matchAll(new RegExp(`(?:^|[{};,])${escaped}(?:,[^{}]*)?\\{([^{}]*)\\}`, "g"))].map((match) => match[1]);
      return new Set(blocks.flatMap((block) => block.split(";").map((declaration) => declaration.split(":")[0].trim()).filter(Boolean)));
    };
    const css = stylesheets();
    const theme = declared(css, ".icon-copy");
    const site = declared(css, "[data-draw]");
    for (const property of ["background-color", "mask", "forced-color-adjust", "print-color-adjust", "display", "flex-shrink", "vertical-align", "width", "height", "color"]) assert.ok(theme.has(property), `the theme's class no longer sets ${property}, so this test proves less than it says`);
    const missing = (mine) => [...theme].filter((property) => !mine.has(property) && !property.startsWith("-webkit-"));
    assert.deepEqual(missing(site), []);
    // And the measure can fail: the same rule with one declaration taken out is found short of it.
    assert.deepEqual(missing(declared(css.replace(/(\[data-draw\]\{[^{}]*)vertical-align:middle;?/, "$1"), "[data-draw]")), ["vertical-align"]);
  });

  test("are drawn by class on every page", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
    for (const path of MOVED) assert.doesNotMatch(html(path), /<svg\b[^>]*viewBox="0 0 256 256"/, `${path} still draws an icon as an inline SVG`);
    const header = region(html("/colors"), "data-header");
    assert.match(header.match(/<button\b[^>]*\sdata-open-search\b[\s\S]*?<\/button>/)[0], /<span class="icon-magnifying-glass"><\/span>/);
    // An icon is an empty element a screen reader passes over, so it carries no aria-hidden of its own.
    assert.doesNotMatch(header, /<span class="icon-[^"]*"[^>]*aria-hidden/);
    // And the stylesheet the pages share has the classes they name.
    for (const name of ["icon-magnifying-glass", "icon-copy", "icon-check", "icon-x\\/20", "icon-caret-up-down"]) assert.ok(stylesheets().includes(`.${name}{`), `the site's CSS has no ${name}`);
  });
});

describe("long text", () => {
  test("is the theme's: the site keeps no stylesheet of its own for it", () => {
    assert.ok(!existsSync(new URL("../src/styles/prose.css", import.meta.url)), "src/styles/prose.css is back");
    assert.ok(!read("../src/styles/global.css").includes("prose.css"), "global.css imports a prose stylesheet");
  });

  test("still sets the guide's pages", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
    const css = readdirSync(new URL("_astro/", OUT)).filter((name) => name.endsWith(".css")).map((name) => readFileSync(new URL(`_astro/${name}`, OUT), "utf8")).join("\n");
    for (const path of ["/start", "/changelog"]) assert.match(html(path), /<div class="prose"/, `${path} has no long text`);
    // Once, from the theme's components: a second copy would mean the site's own rules came back.
    assert.equal(css.match(/\.prose>:first-child\{margin-top:0\}/g)?.length, 1);
    assert.match(css, /\.prose pre:not\(\.code-block \*\)\{[^}]*overflow-x:auto/);
    assert.match(css, /\.prose em\{[^}]*font-style:italic/);
  });
});

describe("Typography", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
  const SETS = ["ss01", "ss02", "ss03", "ss04", "ss05", "ss06", "ss07", "ss08", "ss09"];
  const ADDED = ["characters", "italics", "joined-symbols", "long-text", "before-the-font-loads"];
  /** A section of a page, by the id of its heading, through to its closing tag. */
  const sectionOf = (page, id) => {
    const open = page.indexOf(`<section aria-labelledby="${id}-name"`);
    assert.ok(open >= 0, `no section ${id}`);
    const tags = /<(\/?)section\b[^>]*>/g;
    tags.lastIndex = open;
    for (let depth = 0, tag = tags.exec(page); tag; tag = tags.exec(page)) {
      depth += tag[1] ? -1 : 1;
      if (depth === 0) return page.slice(open, tags.lastIndex);
    }
    throw new Error(`section ${id} never closes`);
  };

  test("has its sections in order: what the page had, what type now does, then the rules", () => {
    const ids = [...region(html("/typography"), "data-page-main").matchAll(/<h2\b[^>]*\sid="([^"]+)"/g)].map((match) => match[1]);
    assert.deepEqual(ids, ["families", "scale", ...ADDED, "rules"]);
  });

  test("shows a specimen and the guide's own words in each new section", () => {
    for (const id of ADDED) {
      const section = sectionOf(html("/typography"), id);
      assert.match(section, new RegExp(`\\sdata-specimen-of="${id}"`), `${id} has no specimen`);
      assert.match(section, /<div class="prose"/, `${id} doesn't say what to do`);
    }
  });

  test("names in the guide's words what each new section's specimen shows", () => {
    const text = (id) => sectionOf(html("/typography"), id).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
    assert.match(text("characters"), /Greek/);
    assert.match(text("characters"), /Привет/);
    assert.match(text("italics"), /11 degrees/);
    assert.match(text("joined-symbols"), /font-ligatures-none/);
    assert.match(text("long-text"), /prose-sm/);
    assert.match(text("before-the-font-loads"), /line breaks/);
  });

  test("has a switch for each of the nine sets, off to begin with", () => {
    const switches = [...sectionOf(html("/typography"), "joined-symbols").matchAll(/<button\b[^>]*\sdata-type-set="([^"]+)"[^>]*>/g)];
    assert.deepEqual(switches.map((match) => match[1]), SETS);
    for (const [tag] of switches) {
      assert.match(tag, /\saria-pressed="false"/);
      assert.match(tag, /\stype="button"/);
    }
    // The samples the switches act on are the families and the scale.
    assert.match(html("/typography"), /<div\b[^>]*\sdata-type-sets(?=[\s=>])/);
  });

  test("keeps the characters of its specimen to one family, so one extended file is fetched", () => {
    const specimen = region(sectionOf(html("/typography"), "characters"), "data-specimen-of");
    assert.match(specimen, /λ/);
    assert.match(specimen, /├──/);
    assert.match(specimen, /Tiếng Việt/);
  });
});

describe("Icons", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
  const table = (name) => JSON.parse(read(`../../../packages/ui/src/lib/icons/${name}.json`));
  const tables = { phosphor: table("phosphor"), bruhs: table("bruhs"), core: table("core") };
  const page = () => html("/icons");
  const main = () => region(page(), "data-page-main");
  /** A section of the page, by the id of its heading, through to its closing tag. */
  const sectionOf = (id) => {
    const open = page().indexOf(`<section aria-labelledby="${id}-name"`);
    assert.ok(open >= 0, `no section ${id}`);
    const tags = /<(\/?)section\b[^>]*>/g;
    tags.lastIndex = open;
    for (let depth = 0, tag = tags.exec(page()); tag; tag = tags.exec(page())) {
      depth += tag[1] ? -1 : 1;
      if (depth === 0) return page().slice(open, tags.lastIndex);
    }
    throw new Error(`section ${id} never closes`);
  };
  /** A button's opening tag. What a tile copies holds markup, so a tag ends at the first > outside a quoted value. */
  const OPEN = /<button\b(?:[^>"]|"[^"]*")*>/;
  const openOf = (tile) => tile.match(OPEN)[0];
  /** Each icon a section shows, as the button that copies it. */
  const tilesIn = (markup) => [...markup.matchAll(new RegExp(`${OPEN.source}[\\s\\S]*?<\\/button>`, "g"))].map(([tile]) => tile).filter((tile) => /\sdata-icon="/.test(openOf(tile)));

  test("has its sections in order: how to write one, the core list, the faces and fruits, the rest, then the rules", () => {
    const ids = [...main().matchAll(/<h2\b[^>]*\sid="([^"]+)"/g)].map((match) => match[1]);
    assert.deepEqual(ids, ["writing-one", "core", "faces-and-fruits", "all-of-phosphor", "rules"]);
  });

  test("shows the Bruh's seven faces and the nine fruits, each drawn, named and copying its class", () => {
    const section = sectionOf("faces-and-fruits");
    const tiles = tilesIn(section);
    assert.deepEqual(tiles.map((tile) => attribute(openOf(tile), "data-icon")), [...FACE_ICONS, ...FRUIT_ICONS]);
    for (const tile of tiles) {
      const open = openOf(tile);
      const name = attribute(open, "data-icon");
      assert.equal(attribute(open, "id"), `icon-${name}`);
      // No library has it, the Mac's among them: it copies as its class and its markup, and is found by its name.
      assert.equal(attribute(open, "data-symbol"), undefined);
      assert.deepEqual(JSON.parse(decode(attribute(open, "data-copy"))), { class: `icon-${name}`, html: `<span class="icon-${name}"></span>` });
      assert.equal(attribute(open, "data-filter"), name);
      const drawn = tile.match(/<span\b[^>]*\sdata-draw="16"[^>]*>/)?.[0];
      assert.ok(drawn, `${name} is not drawn`);
      assert.equal(decode(attribute(drawn, "style")), `--drawing:${dataUrl(svgOf(drawingOf(tables, name)))}`);
      assert.ok(text(tile).includes(name));
    }
    // The faces are one group to the arrow keys and the fruits another.
    assert.equal([...section.matchAll(/<div\b[^>]*\sdata-rove(?=[\s=>])/g)].length, 2);
    assert.ok(/seven faces/.test(text(section)) && /nine fruits/.test(text(section)), "the section doesn't say what it holds");
  });

  test("shows a face at work, large, in an empty state", () => {
    // A face is a solid, so it holds at any size. The page shows how one is drawn at 40px.
    const section = sectionOf("faces-and-fruits");
    assert.match(section, /<span class="icon-bruh-asleep\/24 size-10[^"]*"><\/span>/);
    assert.ok(decode(section).includes('class="icon-bruh-asleep/24 size-10'), "the demo's code doesn't show the class");
  });

  test("says whose drawings the core icons are, and how many of every icon Bruhs draws", () => {
    const ours = Object.keys(tables.core).filter((name) => [16, 20, 24].every((size) => tables.bruhs[name]?.[size])).length;
    assert.equal(ours, 47, "a core icon went back to Phosphor: the page must say which, and this test what it then says");
    assert.ok(text(sectionOf("core")).includes("All 47 are Bruhs' own drawings"), text(sectionOf("core")).slice(0, 300));
    // None is the exception, so no tile says it is Phosphor's.
    for (const tile of tilesIn(sectionOf("core"))) assert.doesNotMatch(text(tile), /Phosphor/);
    // The page's lead: the 47 and the sixteen, and what is left of Phosphor's 1,512.
    assert.ok(text(page()).includes("Bruhs draws 63 of them itself, and the other 1,465 are Phosphor's"), "the lead doesn't say how many are whose");
  });

  test("each fruit sits beside its color on the Colors page, in that color", () => {
    const colors = html("/colors");
    for (const name of FRUIT_ICONS) {
      const heading = colors.match(new RegExp(`<h3\\b[^>]*\\sid="${name}"[^>]*>[\\s\\S]*?<\\/h3>`))?.[0];
      assert.ok(heading, `no band for ${name}`);
      assert.match(heading, new RegExp(`<span\\b[^>]*class="icon-${name}/24[^"]*"[^>]*><\\/span>`), `${name}'s band doesn't show its fruit`);
      // The name is in the scale's darkest shade. The fruit is in the color itself: the 700 shade, which reads on
      // the lightest shades it sits over.
      assert.match(heading.match(/^<h3\b[^>]*>/)[0], new RegExp(`color:\\s*var\\(--color-${name}-950\\)`));
      assert.match(heading.match(/<span\b[^>]*class="icon-[^"]*"[^>]*>/)[0], new RegExp(`style="color:\\s*var\\(--color-${name}-700\\)"`), `${name}'s fruit is not in its color`);
    }
  });

  test("shows each way to write one, drawn by the class it names", () => {
    const writing = sectionOf("writing-one");
    for (const name of ["icon-copy", "icon-copy/20", "icon-copy/24", "icon-lock-fill"]) {
      assert.ok(writing.includes(`<span class="${name}`), `Writing one draws no ${name}`);
      assert.ok(writing.includes(`>${name}</code>`), `Writing one doesn't name ${name}`);
    }
    // A control with only an icon carries the name, and the page shows that as markup a reader can copy.
    assert.match(writing, /aria-label=(?:"|&quot;)Settings(?:"|&quot;)/);
  });

  test("lists the 47 core icons, each drawn, named, and with its SF Symbol", () => {
    const tiles = tilesIn(sectionOf("core"));
    assert.deepEqual(tiles.map((tile) => attribute(openOf(tile), "data-icon")), Object.keys(tables.core));
    for (const tile of tiles) {
      const open = openOf(tile);
      const name = attribute(open, "data-icon");
      assert.equal(attribute(open, "id"), `icon-${name}`);
      assert.equal(attribute(open, "data-symbol"), tables.core[name]);
      // What it copies before the page's script has looked at its drawing: its class, its markup and its symbol.
      assert.deepEqual(JSON.parse(decode(attribute(open, "data-copy"))), { class: `icon-${name}`, html: `<span class="icon-${name}"></span>`, swift: tables.core[name] });
      // A filter finds it by its name and by the Mac's name for it.
      assert.equal(attribute(open, "data-filter"), `${name} ${tables.core[name]}`.toLowerCase());
      // Drawn in the page itself, at 16 and so in the bold cut, with no script and no class of its own in the site's CSS.
      const drawn = tile.match(/<span\b[^>]*\sdata-draw="16"[^>]*>/)?.[0];
      assert.ok(drawn, `${name} is not drawn`);
      assert.equal(decode(attribute(drawn, "style")), `--drawing:${dataUrl(svgOf(drawingOf(tables, name)))}`);
      assert.ok(text(tile).includes(name) && text(tile).includes(tables.core[name]), `${name}'s tile doesn't say its name and its symbol`);
    }
  });

  test("has one tab stop into the core list, and arrows from there", () => {
    const core = sectionOf("core");
    assert.match(core, /<div\b[^>]*\sdata-rove(?=[\s=>])/);
  });

  test("offers three sizes and five formats, and names the Mac's one as what it is", () => {
    const toolbar = region(page(), "data-toolbar");
    assert.equal(attribute(toolbar.match(/^<div\b[^>]*>/)[0], "data-formats"), "class html svg path swift");
    const formats = [...toolbar.matchAll(/<button\b[^>]*\sdata-set-format="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)].map((match) => [match[1], text(match[2])]);
    assert.deepEqual(formats, [["class", "Class"], ["html", "HTML"], ["svg", "SVG"], ["path", "Path"], ["swift", "SF Symbol"]]);
    const sizes = [...toolbar.matchAll(/<button\b[^>]*\sdata-set-icon-size="(\d+)"[^>]*>/g)].map(([tag, size]) => [size, attribute(tag, "aria-pressed")]);
    assert.deepEqual(sizes, [["16", "true"], ["20", "false"], ["24", "false"]]);
    // The size control works by script, so it keeps out of sight until script has run.
    assert.match(region(toolbar, "data-icon-sizes").match(/^<[a-z]+\b[^>]*>/)[0], /\sdata-needs-script(?=[\s=>])/);
  });

  test("leaves the rest of Phosphor to be fetched, and says how many there are", () => {
    const all = sectionOf("all-of-phosphor");
    const more = Object.keys(tables.phosphor).length - Object.keys(tables.core).length;
    assert.equal(more, 1465);
    assert.ok(text(all).includes("1,512") && text(all).includes("1,465"), "the section doesn't say how many icons there are and how many it holds");
    assert.equal(tilesIn(all).length, 0, "the page carries icons it should fetch");
    assert.match(all, /<button\b[^>]*\sdata-icons-load(?=[\s=>])[^>]*>/);
    assert.match(all, /<div\b[^>]*\sdata-icons-all(?=[\s=>])[^>]*\sdata-rove(?=[\s=>])|<div\b[^>]*\sdata-rove(?=[\s=>])[^>]*\sdata-icons-all(?=[\s=>])/);
    // The tile the script copies for each fetched icon is the page's own, so the two can't drift.
    const template = page().match(/<template\b[^>]*\sdata-icon-tile(?=[\s=>])[^>]*>([\s\S]*?)<\/template>/)?.[1];
    assert.ok(template, "the page has no tile for the script to copy");
    const classes = (tile) => attribute(openOf(tile), "class");
    assert.equal(classes(template), classes(tilesIn(sectionOf("core"))[0]));
  });

  test("is light: the page holds the core drawings once and none of the rest", () => {
    assert.ok(page().length < 200_000, `the page is ${page().length} bytes`);
    assert.ok(!page().includes(tables.phosphor.acorn[0][0].slice(0, 60)), "the page holds an icon outside the core list");
    assert.ok(!page().includes(tables.phosphor.copy[1][0].slice(0, 60)), "the page holds a regular cut, which the script fetches when a size asks for it");
  });

  test("serves the table of drawings, and the core icons on their own as they are drawn at each size", () => {
    assert.equal(readFileSync(new URL("icons/phosphor.json", OUT), "utf8"), read("../../../packages/ui/src/lib/icons/phosphor.json"));
    const core = JSON.parse(readFileSync(new URL("icons/core.json", OUT), "utf8"));
    // The core list, then the faces and the fruits: every icon the page draws itself, and search with it.
    assert.deepEqual(Object.keys(core), [...Object.keys(tables.core), ...FACE_ICONS, ...FRUIT_ICONS]);
    assert.equal(core.bruh[24].box, 24);
    // Each is the drawing the class draws: Bruhs' own on a grid of its size where there is one, Phosphor's otherwise.
    for (const name of Object.keys(core)) for (const size of [16, 20, 24]) assert.deepEqual(core[name][size], drawingOf(tables, name, size), `${name} at ${size}`);
    assert.equal(core.check[16].box, 16);
    assert.equal(core.check[24].box, 24);
  });

  test("ships the table once, where the page fetches it, and nothing a bundler picked up beside it", () => {
    // The page's script takes two pure functions from the theme's table module. While that module also read the tables
    // from disk, the bundler followed the read and shipped the folder: a second 1.8 MB table that nothing fetched.
    const bundled = readdirSync(new URL("_astro/", OUT));
    assert.deepEqual(bundled.filter((name) => /\.(?:json|ts)$/.test(name)), []);
    for (const name of bundled) {
      const size = statSync(new URL(`_astro/${name}`, OUT)).size;
      assert.ok(size < 400_000, `_astro/${name} is ${size} bytes`);
    }
  });

  test("credits Phosphor on the page and serves its license beside the table", () => {
    // The drawings are Phosphor's, under the MIT license, which asks that its notice travel with them.
    const rest = sectionOf("all-of-phosphor");
    assert.match(rest, /<a\b[^>]*href="https:\/\/phosphoricons\.com"/);
    assert.match(rest, /<a\b[^>]*href="\/icons\/LICENSE-phosphor\.txt"/);
    assert.equal(readFileSync(new URL("icons/LICENSE-phosphor.txt", OUT), "utf8"), read("../../../packages/ui/src/lib/icons/LICENSE-phosphor.txt"));
  });

  test("offers the rest only where a script can fetch them", () => {
    // With no script nothing loads them, so the panel that says they load when asked for is not shown either.
    const prompt = sectionOf("all-of-phosphor").match(/<div\b[^>]*\sdata-icons-prompt(?=[\s=>])[^>]*>/)?.[0] ?? "";
    assert.match(prompt, /\sdata-needs-script(?=[\s=>])/);
  });

  test("says what the page says in its list of pages", () => {
    // Short enough to sit on one line of its card on the overview, as the cards beside it do.
    assert.equal(pageAt("/icons").line, "Bruhs' own icons, and all of Phosphor");
    assert.doesNotMatch(page(), /Heroicons/);
  });

  test("puts the core icons, the faces and the fruits in search", () => {
    const index = JSON.parse(readFileSync(new URL("search.json", OUT), "utf8"));
    const icons = index.filter((record) => record.k === "icon");
    assert.equal(icons.length, 63);
    assert.deepEqual(icons.slice(47).map((record) => record.n), [...FACE_ICONS, ...FRUIT_ICONS]);
  });
});

describe("Script", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
  const page = () => html("/script");
  /** A section of the page: from its opening tag to its close. */
  const sectionOf = (id) => {
    const markup = page();
    const start = markup.indexOf(`<section aria-labelledby="${id}-name"`);
    assert.ok(start >= 0, `the page has no section ${id}`);
    return region(markup.slice(start), "aria-labelledby");
  };
  /**
   * The rows of a section's list, each as its parts' markup: a term and what is said of it. A part's own label, which
   * a phone shows and a wide window reads out, is not part of what it says.
   */
  const rowsOf = (markup) =>
    [...markup.matchAll(/<div\b[^>]*\sdata-script-row(?=[\s=>])[^>]*>([\s\S]*?)<\/div>/g)].map((row) => [...row[1].matchAll(/<d[td]\b[^>]*>([\s\S]*?)<\/d[td]>/g)].map((cell) => cell[1].replace(/<span\b[^>]*\sdata-label(?=[\s=>])[^>]*>[^<]*<\/span>/, "")));
  /** A table of the guide's section on the script, as plain words. */
  const written = (part) =>
    guide.blocks
      .find((block) => block.address === `the-script/${part}`)
      .markdown.split("\n")
      .filter((line) => line.startsWith("|"))
      .slice(2)
      .map((line) => line.slice(1, -1).split(" | ").map((cell) => cell.trim().replaceAll("`", "")));

  test("has its four sections in order, and stands under Start after Get started", () => {
    assert.deepEqual(headings(page()).map((heading) => heading.id), ["what-it-does", "how-to-load-it", "the-keys", "without-it"]);
    const sidebar = links(region(page(), "data-sidebar")).map((link) => link.href);
    assert.deepEqual(sidebar.slice(0, 4), ["/", "/start", "/script", "/principles"]);
  });

  test("lists the ten things the script does, in the guide's words, each with the section that shows it", () => {
    const rows = rowsOf(sectionOf("what-it-does"));
    assert.equal(rows.length, 10);
    assert.deepEqual(rows.map((row) => [text(row[0]), text(row[1])]), written("what-it-does"));
    // The third cell leads to a section that exists, on a page that is built.
    const shown = rows.map((row) => attribute(row[2].match(/<a\b[^>]*>/)?.[0] ?? "", "href"));
    assert.deepEqual(shown, ["/navigation#tabs", "/overlays#menu", "/overlays#menu", "/overlays#command-palette", "/overlays#command-palette", "/overlays#command-palette", "/overlays#sheet", "/forms#checkbox", "/feedback#toast", "/motion#enter-and-leave"]);
    for (const href of shown) {
      const [path, id] = href.split("#");
      assert.ok(headings(html(path)).some((heading) => heading.id === id), `${href} leads nowhere`);
    }
  });

  test("what it sends a reader to is there: a sheet that a press outside closes, and a word on the palette's key", () => {
    const sheet = demos(html("/overlays")).find((demo) => /<dialog\b[^>]*\sclass="sheet\b/.test(demo.code));
    assert.match(sheet.code, /<dialog id="share" class="sheet[^>]*\sclosedby="any"/);
    const palette = html("/overlays").slice(html("/overlays").indexOf('<section aria-labelledby="command-palette-name"'));
    assert.match(text(palette.slice(0, palette.indexOf("data-demo"))), /data-hotkey="k"/);
  });

  test("shows the two functions and both ways to load it, each with a button that copies it", () => {
    const copies = [...page().matchAll(/<button\b[^>]*\sdata-copy-text="([^"]*)"[^>]*>/g)].map((found) => decode(found[1]));
    assert.ok(copies.includes('import "@bruhs/theme/script";'), "the import is not there to copy");
    assert.ok(copies.includes('<script type="module" src="https://cdn.jsdelivr.net/npm/@bruhs/theme/dist/bruhs.js"></script>'), "the script tag is not there to copy");
    const functions = copies.find((code) => code.startsWith('import { leave, toast } from "@bruhs/theme/script";'));
    assert.ok(functions, "the two functions are not shown");
    // A tone is its class, as everywhere.
    assert.match(functions, /tone: "tone-critical"/);
    // The sections they sit in.
    assert.match(sectionOf("how-to-load-it"), /data-copy-text="import &quot;@bruhs\/theme\/script&quot;;"/);
    // And the limit it is held to.
    assert.match(text(sectionOf("how-to-load-it")), /6 KB compressed/);
  });

  test("lists the keys as keys, by what they work in, in the guide's words", () => {
    const rows = rowsOf(sectionOf("the-keys"));
    const guides = written("the-keys");
    assert.deepEqual(rows.map((row) => [text(row[0]), text(row[2])]), guides.map((row) => [row[0], row[2]]));
    const caps = rows.map((row) => [...row[1].matchAll(/<kbd class="kbd"[^>]*>([^<]+)<\/kbd>/g)].map((cap) => decode(cap[1])));
    assert.deepEqual(caps, [["←", "→", "Home", "End"], ["↓", "↑", "Home", "End"], ["↓", "↑", "Enter", "⌘", "K", "Ctrl", "K"], ["F8"]]);
    // An arrow is a sign to the eye and a word to a screen reader, and so are the two keys that are held.
    for (const [sign, word] of [["←", "Left"], ["→", "Right"], ["↓", "Down"], ["↑", "Up"], ["⌘", "Command"], ["Ctrl", "Control"]]) {
      assert.match(sectionOf("the-keys"), new RegExp(`<kbd class="kbd" aria-hidden="true">${sign}</kbd>\\s*<span class="sr-only">${word}</span>`), `${sign} is not read as ${word}`);
    }
    // A key whose cap is its name is read as it is.
    assert.ok(sectionOf("the-keys").includes('<kbd class="kbd">Home</kbd>'));
    // A letter is no one key, so it is written as words.
    assert.match(text(rows[1][1]), /a letter/);
  });

  test("says how to keep the script off another library's widget, and how a page with no build calls toast()", () => {
    assert.match(text(sectionOf("what-it-does")), /data-bruhs="off"/);
    assert.doesNotMatch(text(page()), /acts only on markup that asks for it/);
    const copies = [...page().matchAll(/<button\b[^>]*\sdata-copy-text="([^"]*)"[^>]*>/g)].map((found) => decode(found[1]));
    assert.ok(copies.some((code) => code.includes('import { toast } from "https://cdn.jsdelivr.net/npm/@bruhs/theme/dist/bruhs.js";')), "a page with no build is not shown how to call toast()");
  });

  test("the site's own list of keys names the one that reaches a toast", () => {
    const keys = region(page(), "data-keys-dialog");
    assert.match(keys, /<kbd class="kbd">F8<\/kbd>/);
  });

  test("says what each piece does without it, in the guide's words", () => {
    const rows = rowsOf(sectionOf("without-it"));
    assert.deepEqual(rows.map((row) => row.map(text)), written("without-it"));
    assert.equal(rows.length, 7);
  });

  test("each list is rows that stack on a phone and line up under labels on a wide window, and no part is left unnamed", () => {
    for (const [id, names] of [["what-it-does", ["It does", "For", "Shown on"]], ["the-keys", ["In", "Keys", "What they do"]], ["without-it", ["Piece", "Without the script"]]]) {
      const section = sectionOf(id);
      // A sentence is never cut off at the edge of a phone: nothing here scrolls sideways.
      assert.doesNotMatch(section, /<table\b/, `${id} is a table again`);
      // The line of labels is for the eye on a wide window.
      const line = section.match(/<div aria-hidden="true" class="([^"]*)">([\s\S]*?)<\/div>/);
      assert.ok(line, `${id} has no line of labels`);
      assert.match(line[1], /\bhidden\b[^"]*\bmd:grid\b/);
      assert.deepEqual([...line[2].matchAll(/<span>([^<]+)<\/span>/g)].map((found) => found[1]), names);
      // Every part after the term says what it is, where the line of labels is not shown or not read.
      if (names.length === 3) {
        for (const row of [...section.matchAll(/<div\b[^>]*\sdata-script-row(?=[\s=>])[^>]*>([\s\S]*?)<\/div>/g)]) {
          assert.deepEqual([...row[1].matchAll(/<span\b[^>]*\sdata-label(?=[\s=>])[^>]*>([^<]+)<\/span>/g)].map((found) => found[1]), names.slice(1), `${id}: a part has no label`);
        }
      }
    }
  });

  test("its plain text is the guide's section, and search finds its sections", () => {
    const plain = readFileSync(new URL("script.md", OUT), "utf8");
    for (const heading of ["What it does", "How to load it", "The keys", "Without it"]) assert.match(plain, new RegExp(`^### 21\\.\\d ${heading}$`, "m"), heading);
    const index = JSON.parse(readFileSync(new URL("search.json", OUT), "utf8"));
    assert.ok(index.some((record) => record.u === "/script#the-keys" || (record.p === "/script" && record.n === "The keys")), "search has no record for The keys");
  });
});

describe("a demo's code", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
  const withDemos = pages.map((page) => page.path).filter((path) => /\sdata-demo(?=[\s=>])/.test(html(path)));
  /** The first block of code in each demo of a page, as it is in the page. */
  const blocks = (path) => [...html(path).matchAll(/<div\b[^>]*\sdata-demo-code(?=[\s=>])[^>]*>(<pre class="shiki[\s\S]*?<\/pre>)/g)].map((found) => found[1]);
  /** Each run of one color in a block: its variable and its text. A browser shapes each run by itself. */
  const runs = (block) => [...block.matchAll(/<span style="color:var\((--[a-z-]+)\)">([^<]*)<\/span>/g)].map(([, color, words]) => `${color} ${words}`);

  test("is colored by the site's own function, which a browser can run again", () => {
    let count = 0;
    for (const path of withDemos) {
      const shown = demos(html(path));
      const printed = blocks(path);
      assert.equal(printed.length, shown.length, `${path}: a demo's code box is not marked`);
      for (const [at, demo] of shown.entries()) {
        assert.equal(printed[at], colorHtml(demo.code), `${path}: demo ${at + 1} is not printed by colorHtml`);
        count += 1;
      }
    }
    assert.ok(count >= 40, `only ${count} demos`);
  });

  test("is drawn as the build's highlighter draws it: the same runs, each in the same color", async () => {
    // So a page's code looks the same whichever of the two colored it, and the guide's code and a demo's agree.
    for (const path of withDemos) {
      for (const [at, demo] of demos(html(path)).entries()) {
        assert.deepEqual(runs(colorHtml(demo.code)), runs(await highlight(demo.code, "html")), `${path}: demo ${at + 1}`);
      }
    }
  });
});

describe("code to read and to copy", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
  /** A block of highlighted code as the text it shows. */
  const shown = (pre) => decode(pre.replace(/<[^>]*>/g, "").replace(/&#x([0-9A-Fa-f]+);/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16))));
  /** Every element of a page that carries a marker, from its opening tag to its close. */
  const regions = (markup, marker) => [...markup.matchAll(new RegExp(`<[a-z0-9]+\\b[^>]*\\s${marker}(?=[\\s=>])`, "g"))].map((found) => ({ at: found.index, markup: region(markup.slice(found.index), marker) }));
  /** The code a block of the guide's Markdown fences, in order. */
  const fenced = (markdown) => [...markdown.matchAll(/^( *)```[a-z]*\n([\s\S]*?)\n\1```$/gm)].map(([, indent, code]) => code.split("\n").map((line) => line.slice(indent.length)).join("\n"));
  /** What a page's buttons copy from a block of code that stands by itself, in order. */
  const copied = (path) => regions(html(path), "data-snippet").map((snippet) => decode(attribute(snippet.markup.match(/<button\b[^>]*\sdata-copy-text="[^"]*"[^>]*>/)?.[0] ?? "", "data-copy-text") ?? ""));

  test("no block of code on the site is without a button that copies what it shows", () => {
    let count = 0;
    for (const page of pages) {
      const markup = html(page.path);
      const held = [...regions(markup, "data-snippet"), ...regions(markup, "data-demo")];
      for (const pre of markup.matchAll(/<pre class="shiki/g)) {
        assert.ok(held.some((box) => pre.index > box.at && pre.index < box.at + box.markup.length), `${page.path}: a block of code stands with no button to copy it: ${text(markup.slice(pre.index, pre.index + 300)).slice(0, 80)}`);
      }
      for (const snippet of regions(markup, "data-snippet")) {
        const blocks = [...snippet.markup.matchAll(/<pre class="shiki[\s\S]*?<\/pre>/g)];
        const buttons = [...snippet.markup.matchAll(/<button\b[^>]*\sdata-copy-text="([^"]*)"[^>]*>/g)];
        assert.equal(blocks.length, 1, `${page.path}: a snippet holds one block of code`);
        assert.equal(buttons.length, 1, `${page.path}: a snippet holds one button`);
        assert.equal(decode(buttons[0][1]), shown(blocks[0][0]), `${page.path}: the button copies something other than the code on show`);
        // It is offered only where a script can copy.
        assert.match(buttons[0][0], /\sdata-needs-script(?=[\s=>])/, `${page.path}: the button shows with script off`);
        count += 1;
      }
    }
    assert.ok(count >= 15, `only ${count} blocks of code that stand by themselves`);
  });

  test("a page of the guide's own words copies each of the guide's code blocks as the guide wrote it", () => {
    let count = 0;
    for (const page of pages.filter((entry) => entry.kind === "guide")) {
      const written = expand(page.guide, guide.blocks).flatMap((block) => fenced(block.markdown));
      assert.deepEqual(copied(page.path), written, page.path);
      count += written.length;
    }
    assert.ok(count >= 7, `only ${count} code blocks on the guide's pages`);
  });

  test("a code block of the guide's is drawn as a snippet is: the same button, and the code in one frame", () => {
    const button = (markup) => markup.match(/<button\b[^>]*\sdata-copy-text="[^"]*"[^>]*>[\s\S]*?<\/button>/)[0].replace(/\sdata-copy-text="[^"]*"/, "").replace(/\s+/g, " ").replace(/> </g, "><");
    const own = regions(html("/script"), "data-snippet")[0].markup;
    const guides = regions(html("/start"), "data-snippet")[0]?.markup;
    assert.ok(guides, "the guide's code blocks are not snippets");
    assert.equal(button(guides), button(own));
    // The frame is the theme's code block, so long text draws no second frame round the code inside it.
    assert.match(guides, /^<div\b[^>]*class="[^"]*\bcode-block\b/);
    // It says what the code is, as a snippet does.
    assert.match(text(guides), /^CSS Copy Copied/);
    assert.deepEqual(regions(html("/mac"), "data-snippet").map((snippet) => text(snippet.markup).split(" ")[0]), ["Swift", "Swift", "Swift", "Shell", "Swift", "Shell", "Script"]);
  });

  test("the keys dialog draws a key that is a sign and says its name", () => {
    const keys = region(html("/"), "data-keys-dialog");
    const said = Object.fromEntries([...keys.matchAll(/<kbd class="kbd" aria-hidden="true">([^<]+)<\/kbd>\s*<span class="sr-only">([^<]+)<\/span>/g)].map(([, sign, word]) => [decode(sign), word]));
    assert.deepEqual(said, { "⌘": "Command", Ctrl: "Control", "/": "Slash", "↑": "Up", "↓": "Down", "←": "Left", "→": "Right", "[": "Left bracket", "]": "Right bracket", "?": "Question mark", Esc: "Escape" });
    // A key whose cap is its name is read as it is.
    for (const cap of ["Home", "End", "Enter", "Shift", "K", "F", "T", "F8"]) assert.ok(keys.includes(`<kbd class="kbd">${cap}</kbd>`), `${cap} lost its cap`);
    // No sign is left for a screen reader to make what it can of.
    const bare = [...keys.matchAll(/<kbd class="kbd">([^<]+)<\/kbd>/g)].map((cap) => decode(cap[1])).filter((cap) => !/^[A-Z][A-Za-z0-9]*$/.test(cap));
    assert.deepEqual(bare, []);
  });

  test("the Script page and the keys dialog say a sign's name in the same words", () => {
    const said = (markup) => Object.fromEntries([...markup.matchAll(/<kbd class="kbd" aria-hidden="true">([^<]+)<\/kbd>\s*<span class="sr-only">([^<]+)<\/span>/g)].map(([, sign, word]) => [decode(sign), word]));
    const dialog = said(region(html("/script"), "data-keys-dialog"));
    const page = said(html("/script").replace(region(html("/script"), "data-keys-dialog"), ""));
    for (const [sign, word] of Object.entries(page)) assert.equal(dialog[sign], word, `${sign} is ${word} on the page`);
    assert.ok(Object.keys(page).length >= 6);
  });
});
