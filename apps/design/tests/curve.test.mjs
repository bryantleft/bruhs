// An easing drawn as a curve. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { test } from "node:test";
import { curvePath, parseCurve } from "../src/site/curve.ts";

test("draws the standard curve from the bottom left to the top right", () => {
  assert.equal(curvePath([0.2, 0, 0, 1], 100), "M0,100 C20,100 0,0 100,0");
});

test("draws an overshoot above the box", () => {
  assert.equal(curvePath([0.34, 1.56, 0.64, 1], 100), "M0,100 C34,-56 64,0 100,0");
});

test("keeps two decimals at other sizes", () => {
  assert.equal(curvePath([0.23, 1, 0.32, 1], 64), "M0,64 C14.72,0 20.48,0 64,0");
});

test("parses a cubic-bezier as the theme writes it", () => {
  assert.deepEqual(parseCurve("cubic-bezier(0.23, 1, 0.32, 1)"), [0.23, 1, 0.32, 1]);
  assert.deepEqual(parseCurve("cubic-bezier(0.34,1.56,0.64,1)"), [0.34, 1.56, 0.64, 1]);
});

test("stops at an easing it can't draw", () => {
  for (const value of ["ease-in-out", "linear", "cubic-bezier(0.2, 0, 0)", "steps(4)", ""]) assert.throws(() => parseCurve(value), /cubic-bezier/, value);
});
