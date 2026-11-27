// Which page a mistyped address most likely meant. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { test } from "node:test";
import { nearestPage } from "../src/site/not-found.ts";
import { pages } from "../src/site/pages.ts";

const meant = (address) => nearestPage(address, pages)?.path ?? null;

test("a page's name in the singular, or with a letter wrong, finds the page", () => {
  assert.equal(meant("/color"), "/colors");
  assert.equal(meant("/colour"), "/colors");
  assert.equal(meant("/button"), "/buttons");
  assert.equal(meant("/typograhpy"), "/typography");
});

test("two letters swapped count as one slip, so a short name finds its page too", () => {
  assert.equal(meant("/fomrs"), "/forms");
  assert.equal(meant("/roels"), "/roles");
  assert.equal(meant("/iocns"), "/icons");
});

test("a page's own name finds it where its address differs", () => {
  assert.equal(meant("/logo"), "/bruhs");
  assert.equal(meant("/getting-started"), "/start");
});

test("case, a trailing slash, an old .html and a folder in front are all looked past", () => {
  assert.equal(meant("/Colors/"), "/colors");
  assert.equal(meant("/radius.html"), "/radius");
  assert.equal(meant("/docs/motion"), "/motion");
});

test("an address that is like no page finds none, and neither does the bare root", () => {
  assert.equal(meant("/zzzzqqq"), null);
  assert.equal(meant("/x"), null);
  assert.equal(meant("/"), null);
  assert.equal(meant("/404"), null);
});

test("a name it finds is the page's own", () => {
  assert.deepEqual(nearestPage("/color", pages), { path: "/colors", name: "Colors" });
});
