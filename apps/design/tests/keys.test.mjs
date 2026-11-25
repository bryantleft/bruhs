// What a key does, and where an arrow goes. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { test } from "node:test";
import { actionFor, neighbour } from "../src/site/keys.ts";

const press = (key, more = {}) => actionFor({ key, meta: false, ctrl: false, alt: false, shift: false, target: "other", singleKeys: true, hasFilter: true, ...more });

test("Command K and Control K open search from anywhere, even a text field", () => {
  for (const target of ["other", "text", "demo"]) {
    assert.equal(press("k", { meta: true, target }), "search", target);
    assert.equal(press("k", { ctrl: true, target }), "search", target);
    assert.equal(press("K", { meta: true, shift: true, target }), "search", target);
  }
  assert.equal(press("k"), null, "K alone is a letter");
  assert.equal(press("k", { meta: true, singleKeys: false }), "search", "turning single keys off leaves it");
});

test("slash filters where there is a filter and searches where there is none", () => {
  assert.equal(press("/"), "filter");
  assert.equal(press("/", { hasFilter: false }), "search");
});

test("each single key has its action", () => {
  assert.deepEqual(["f", "t", "[", "]", "?"].map((key) => press(key)), ["format-next", "theme", "previous-page", "next-page", "keys"]);
  assert.equal(press("F", { shift: true }), "format-previous");
  assert.equal(press("T", { shift: true }), "theme", "Caps Lock or Shift still switches the theme");
  assert.equal(press("?", { shift: true }), "keys", "a question mark needs Shift on most keyboards");
});

test("single keys do nothing while typing, in a demo, with a modifier, or when switched off", () => {
  for (const key of ["f", "t", "[", "]", "?", "/"]) {
    assert.equal(press(key, { target: "text" }), null, `${key} while typing`);
    assert.equal(press(key, { target: "demo" }), null, `${key} in a demo`);
    assert.equal(press(key, { meta: true }), null, `Command ${key}`);
    assert.equal(press(key, { ctrl: true }), null, `Control ${key}`);
    assert.equal(press(key, { alt: true }), null, `Option ${key}`);
    assert.equal(press(key, { singleKeys: false }), null, `${key} switched off`);
  }
});

test("a key with no action is left alone", () => {
  for (const key of ["a", "Enter", " ", "ArrowDown", "Tab", "Escape", "1"]) assert.equal(press(key), null, key);
});

// Two bands of eleven shades, each 100 wide and 104 tall, the second under the first.
const band = (top) => Array.from({ length: 11 }, (_, index) => ({ x: index * 100, y: top, width: 100, height: 104 }));
const bands = [...band(0), ...band(108)];

test("arrows move within a band of eleven and between bands", () => {
  assert.equal(neighbour("ArrowRight", 4, bands), 5);
  assert.equal(neighbour("ArrowLeft", 4, bands), 3);
  assert.equal(neighbour("ArrowRight", 10, bands), 10, "the end of a band is an edge");
  assert.equal(neighbour("ArrowLeft", 11, bands), 11, "and so is its start");
  assert.equal(neighbour("ArrowDown", 5, bands), 16);
  assert.equal(neighbour("ArrowUp", 16, bands), 5);
  assert.equal(neighbour("ArrowUp", 5, bands), 5);
  assert.equal(neighbour("ArrowDown", 16, bands), 16);
});

test("Home and End go to the ends of the group", () => {
  assert.equal(neighbour("Home", 14, bands), 0);
  assert.equal(neighbour("End", 3, bands), 21);
});

test("a band folded into six and five still moves by what is above and below", () => {
  // Six shades 60 wide, then five 72 wide under them: the phone's band.
  const folded = [...Array.from({ length: 6 }, (_, i) => ({ x: i * 60, y: 0, width: 60, height: 72 })), ...Array.from({ length: 5 }, (_, i) => ({ x: i * 72, y: 72, width: 72, height: 72 }))];
  assert.equal(neighbour("ArrowDown", 0, folded), 6);
  assert.equal(neighbour("ArrowDown", 5, folded), 10, "the last of six sits over the last of five");
  assert.equal(neighbour("ArrowUp", 7, folded), 1);
  assert.equal(neighbour("ArrowRight", 5, folded), 5, "a row's end is an edge, though the list goes on");
});

test("arrows in a list of rows move one at a time", () => {
  const rows = Array.from({ length: 4 }, (_, index) => ({ x: 0, y: index * 44, width: 700, height: 40 }));
  assert.equal(neighbour("ArrowDown", 0, rows), 1);
  assert.equal(neighbour("ArrowUp", 2, rows), 1);
  assert.equal(neighbour("ArrowDown", 3, rows), 3);
  assert.equal(neighbour("ArrowRight", 1, rows), 1);
});

test("a key that moves nothing, or a place that isn't in the group, stays put", () => {
  assert.equal(neighbour("Enter", 2, bands), 2);
  assert.equal(neighbour("ArrowDown", 99, bands), 99);
  assert.equal(neighbour("ArrowDown", 0, []), 0);
});
