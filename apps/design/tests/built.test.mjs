// Holds the built site to the page list. Reads `dist`, so it needs `pnpm run build` first: `pnpm run check` does both.
// Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { cutGuide, outlineOf } from "../src/site/guide.ts";
import { GROUPS, neighbours, pageAt, pages } from "../src/site/pages.ts";

const OUT = new URL("../dist/", import.meta.url);
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const guide = cutGuide(read("../../../packages/ui/AGENTS.md"));
const changelog = read("../../../packages/ui/CHANGELOG.md");
const outline = (page) => outlineOf(page, guide.blocks, changelog);

/** Pages already in the new shell. It grows with each task that moves pages, until it is every page. */
const MOVED = ["/"];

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

describe("the built site", { skip: built ? false : "there is no build in dist: run `pnpm run build` first" }, () => {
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
