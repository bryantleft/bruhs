// The guide cut into blocks, and each block's page. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cutChangelog, cutGuide, expand, markdownOf, outlineOf, slug } from "../src/site/guide.ts";
import { pageAt, pages } from "../src/site/pages.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const guide = cutGuide(read("../../../packages/ui/AGENTS.md"));
const addresses = guide.blocks.map((block) => block.address);

test("slug drops numbers and punctuation", () => {
  assert.equal(slug("3. Color vocabulary"), "color-vocabulary");
  assert.equal(slug("10.1 Buttons"), "buttons");
  assert.equal(slug("Canvas / panel / card tones"), "canvas-panel-card-tones");
  assert.equal(slug("Empty, error and 404 states"), "empty-error-and-404-states");
});

test("cuts the guide into an opening and blocks", () => {
  assert.match(guide.opening, /^# Bruhs design system guide/);
  assert.doesNotMatch(guide.opening, /## 1\. Adoption/);
  for (const address of ["motion", "motion/durations", "component-patterns", "component-patterns/buttons", "when-in-doubt"]) assert.ok(addresses.includes(address), address);
  assert.equal(new Set(addresses).size, addresses.length, "addresses are unique");
  for (const block of guide.blocks) {
    // Outside its code: a snippet may hold a line that starts with a hash, such as a shell comment.
    const prose = block.markdown.replace(/^```[\s\S]*?^```/gm, "");
    assert.doesNotMatch(prose, /^#{1,3} /m, `${block.address} holds a heading of its own or a deeper section's`);
    assert.doesNotMatch(prose, /^---$/m, `${block.address} holds a rule between sections`);
    assert.equal(block.markdown, block.markdown.trim(), `${block.address} is trimmed`);
  }
  const buttons = guide.blocks.find((block) => block.address === "component-patterns/buttons");
  assert.deepEqual([buttons.title, buttons.heading, buttons.depth], ["Buttons", "10.1 Buttons", 3]);
  assert.match(buttons.markdown, /^Use `btn` with a tone class\./);
});

test("expand follows guide order and reads a star", () => {
  assert.deepEqual(expand(["motion/rules", "motion"], guide.blocks).map((block) => block.address), ["motion", "motion/rules"]);
  assert.deepEqual(expand(["motion/*"], guide.blocks).map((block) => block.address), ["motion", "motion/durations", "motion/easings", "motion/enter-and-leave", "motion/rules"]);
});

test("expand names an unknown address", () => {
  assert.throws(() => expand(["no-such"], guide.blocks), /no-such/);
  assert.throws(() => expand(["no-such/*"], guide.blocks), /no-such/);
});

test("every block of the guide belongs to exactly one page", () => {
  const claims = new Map(addresses.map((address) => [address, []]));
  for (const page of pages) for (const block of expand(page.guide, guide.blocks)) claims.get(block.address).push(page.path);
  const unclaimed = [...claims].filter(([, by]) => by.length === 0).map(([address]) => address);
  const doubled = [...claims].filter(([, by]) => by.length > 1).map(([address, by]) => `${address} (${by.join(", ")})`);
  assert.deepEqual({ unclaimed, doubled }, { unclaimed: [], doubled: [] });
});

test("a page renders only blocks it covers", () => {
  for (const page of pages) {
    const covered = new Set(expand(page.guide, guide.blocks).map((block) => block.address));
    for (const block of expand(page.renders ?? [], guide.blocks)) assert.ok(covered.has(block.address), `${page.path} renders ${block.address} without covering it`);
  }
});

test("a guide page's outline nests the guide's headings", () => {
  const start = outlineOf(pageAt("/start"), guide.blocks);
  assert.deepEqual(start.map((entry) => entry.id), ["adoption", "global-document-setup"]);
  assert.deepEqual(start[0].children.map((child) => child.title), ["Option A: Tailwind v4 (preferred)", "Tokens without the components", "Keep it in the vocabulary", "Option B: Compiled CSS", "Option C: Host the files"]);
});

test("a guide page on one section lists that section's parts, not the section", () => {
  // Its heading would repeat the page's title.
  assert.deepEqual(outlineOf(pageAt("/responsive"), guide.blocks).map((entry) => entry.id), ["layout-shifts", "typography", "under-a-finger", "rules"]);
  assert.deepEqual(outlineOf(pageAt("/writing"), guide.blocks), []);
});

test("a hand-built page's outline ends with the blocks it renders", () => {
  const colors = outlineOf(pageAt("/colors"), guide.blocks);
  assert.deepEqual(colors.map((entry) => entry.id), ["accents", "neutrals", "utilities", "canvas-panel-card-tones", "opacity-conventions"]);
  assert.equal(colors[3].title, "Canvas / panel / card tones");
  assert.deepEqual(colors[0].children.map((child) => child.id), ["lychee", "persimmon", "durian", "pandan", "blueberry", "mangosteen", "dragonfruit"]);
});

test("section ids are unique within every page's outline", () => {
  for (const page of pages) {
    const ids = outlineOf(page, guide.blocks).flatMap((entry) => [entry.id, ...(entry.children ?? []).map((child) => child.id)]);
    assert.equal(new Set(ids).size, ids.length, `${page.path}: ${ids.join(", ")}`);
  }
});

test("the changelog's outline is its versions", () => {
  const outline = outlineOf(pageAt("/changelog"), guide.blocks, read("../../../packages/ui/CHANGELOG.md"));
  assert.ok(outline.length >= 1);
  for (const version of outline) assert.match(version.id, /^\d+\.\d+\.\d+$/);
  assert.ok(outline.some((version) => version.id === "0.5.0"));
  assert.deepEqual(outline.find((version) => version.id === "0.5.0"), { id: "0.5.0", title: "0.5.0" });
});

test("a page's plain text carries its blocks word for word", () => {
  const text = markdownOf(pageAt("/motion"), guide);
  assert.match(text, /^# Motion\n\nDurations, easing curves, and four ways to enter and leave\.\n\n## 7\. Motion\n/);
  assert.ok(text.includes("| `duration-fast` | 150ms | Hover, button press, small state changes (default) |"));
  assert.ok(text.includes("### Rules"));
  assert.ok(text.endsWith("\n") && !text.endsWith("\n\n"));
});

test("a page with no block takes the text it is given", () => {
  assert.equal(markdownOf(pageAt("/agents"), guide, "The setup guide."), "# Agents\n\nCopy the setup guide for your coding agent.\n\nThe setup guide.\n");
});

test("a page with blocks takes the text it is given after them", () => {
  const text = markdownOf(pageAt("/bruhs"), guide, "The logo's code.");
  assert.match(text, /^# Logo\n\n[^\n]+\.\n\n## 20\. Brand assets\n/);
  assert.ok(text.endsWith("\n\nThe logo's code.\n"));
});

test("cuts the changelog at each version", () => {
  const releases = cutChangelog("# Changelog\n\n## 0.6.0 (2026-11-25)\n\nNew.\n\n### Added\n\n- A thing.\n\n## 0.5.0 (2026-11-24)\n\nOlder.\n");
  assert.deepEqual(releases, [
    { version: "0.6.0", date: "2026-11-25", markdown: "New.\n\n### Added\n\n- A thing." },
    { version: "0.5.0", date: "2026-11-24", markdown: "Older." },
  ]);
  assert.deepEqual(cutChangelog("# Changelog\n\nNothing yet.\n"), []);
});
