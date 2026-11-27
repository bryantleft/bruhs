// The page list. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { GROUPS, neighbours, pageAt, pages } from "../src/site/pages.ts";

const tokens = JSON.parse(readFileSync(new URL("../../../packages/ui/src/lib/tokens.json", import.meta.url), "utf8"));

test("lists 30 pages with unique paths and names", () => {
  assert.equal(pages.length, 30);
  assert.equal(new Set(pages.map((page) => page.path)).size, 30);
  assert.equal(new Set(pages.map((page) => page.name)).size, 30);
  for (const page of pages) assert.match(page.path, /^\/[a-z-]*$/, page.path);
});

test("keeps every address the site has today", () => {
  const today = ["/", "/agents", "/appearance", "/badges", "/bruhs", "/buttons", "/code", "/colors", "/dither", "/elevation", "/feedback", "/forms", "/icons", "/motion", "/overlays", "/radius", "/spacing", "/surfaces", "/typography"];
  for (const path of today) assert.doesNotThrow(() => pageAt(path), path);
});

test("groups run in sidebar order, then the header's pages", () => {
  assert.deepEqual(GROUPS, ["Start", "Foundations", "Components", "Guidelines", "Brand"]);
  const order = [...GROUPS, "Header"];
  const ranks = pages.map((page) => order.indexOf(page.group));
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
  assert.deepEqual(pages.filter((page) => page.group === "Header").map((page) => page.name), ["Agents", "Changelog"]);
});

test("every page has a line under 90 characters with no full stop", () => {
  for (const page of pages) {
    assert.ok(page.line.length > 10 && page.line.length < 90, `${page.path}: ${page.line.length}`);
    assert.doesNotMatch(page.line, /\.$/, page.path);
  }
});

test("pageAt ignores a trailing slash and throws on an unknown path", () => {
  assert.equal(pageAt("/colors/").name, "Colors");
  assert.equal(pageAt("/").name, "Overview");
  assert.throws(() => pageAt("/nope"), /\/nope/);
});

test("neighbours walk the sidebar order and stop at its ends", () => {
  assert.equal(neighbours("/").previous, undefined);
  assert.equal(neighbours("/").next.path, "/start");
  assert.equal(neighbours("/colors").previous.path, "/principles");
  assert.equal(neighbours("/dither").next, undefined);
  assert.deepEqual(neighbours("/agents"), {});
});

test("Colors lists the nine scales of the token file, red first and the neutrals last", () => {
  // The token file keeps the stylesheet's order, which starts at dragonfruit. The page keeps the order people know.
  const scales = [...new Set(Object.keys(tokens.colors).filter((name) => /-\d+$/.test(name)).map((name) => name.replace(/-\d+$/, "")))];
  const listed = pageAt("/colors").sections.flatMap((section) => section.children.map((child) => child.id));
  assert.equal(scales.length, 9);
  assert.deepEqual([...listed].sort(), [...scales].sort());
  assert.deepEqual(listed, ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit", "rambutan", "longan"]);
});

test("the script has a page under Start, after Get started, with four sections", () => {
  const start = pages.filter((page) => page.group === "Start").map((page) => page.name);
  assert.deepEqual(start, ["Overview", "Get started", "Script", "Principles"]);
  const page = pageAt("/script");
  assert.equal(page.line, "One optional file for tabs, menus, the palette and toasts");
  assert.deepEqual(page.sections?.map((section) => section.id), ["what-it-does", "how-to-load-it", "the-keys", "without-it"]);
  // It covers the guide's section on the script, so its plain text is the guide's.
  assert.deepEqual(page.guide, ["the-script/*"]);
});

