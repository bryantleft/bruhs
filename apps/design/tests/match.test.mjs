// Scoring for search and the page filter. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { test } from "node:test";
import { matches, score } from "../src/site/match.ts";

test("ranks equal over prefix over part over inside", () => {
  const ranked = [score("btn", "btn"), score("btn", "btn-primary"), score("primary", "btn-primary"), score("rim", "btn-primary")];
  assert.deepEqual(ranked, [...ranked].sort((a, b) => b - a));
  assert.equal(new Set(ranked).size, 4);
  assert.ok(ranked[3] > 0);
});

test("every term must match", () => {
  assert.ok(score("pers 5", "persimmon-500") > 0);
  assert.equal(score("pers zz", "persimmon-500"), 0);
});

test("a whole part beats the start of one", () => {
  assert.ok(score("pers 50", "persimmon-50") > score("pers 50", "persimmon-500"));
  assert.ok(score("pers 500", "persimmon-500") > score("pers 500", "persimmon-50"));
});

test("matches other strings, and a name outranks them", () => {
  assert.ok(score("da78", "persimmon-500", ["#da7825"]) > 0);
  assert.ok(score("canvas", "canvas", []) > score("canvas", "longan-950", ["canvas"]));
});

test("ignores case", () => {
  assert.equal(score("BTN", "btn-primary"), score("btn", "btn-primary"));
  assert.ok(score("soft", "Soft") > 0);
});

test("survives odd input", () => {
  for (const query of ["[", "(", "\\", ".*", "a".repeat(500), "🍊", "  [  ( "]) {
    assert.equal(typeof score(query, "btn-primary", ["var(--role-x)"]), "number", query);
    assert.equal(typeof matches(query, "btn-primary"), "boolean", query);
  }
  assert.equal(score("", "btn"), 0);
  assert.equal(score("   ", "btn"), 0);
  assert.ok(score("(", "var(--role-x)") > 0, "a bracket is a letter like any other");
});

test("the page filter shows everything for an empty query and narrows after", () => {
  assert.equal(matches("", "accent-fill persimmon-500 primary controls"), true);
  assert.equal(matches("  ", "accent-fill"), true);
  assert.equal(matches("acc", "accent-fill persimmon-500 primary controls"), true);
  assert.equal(matches("acc prim", "accent-fill persimmon-500 primary controls"), true);
  assert.equal(matches("acc zz", "accent-fill persimmon-500 primary controls"), false);
});
