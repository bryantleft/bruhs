// Copy formats. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { test } from "node:test";
import { copyMessage, FORMAT_LABELS, FORMATS, nextFormat, pick, readFormat } from "../src/site/formats.ts";

test("there are eight formats, each with a label", () => {
  // The last three are an icon's: its markup, an SVG to paste, and its path data.
  assert.deepEqual(FORMATS, ["class", "variable", "value", "hex", "swift", "html", "svg", "path"]);
  assert.deepEqual(FORMAT_LABELS, { class: "Class", variable: "Variable", value: "Value", hex: "Hex", swift: "Swift", html: "HTML", svg: "SVG", path: "Path" });
});

test("readFormat keeps a known format and turns anything else into class", () => {
  for (const format of FORMATS) assert.equal(readFormat(format), format);
  // An old name, an empty store, a private window and garbage all read as the default.
  for (const stored of ["oklch", "Class", "", null, undefined, 3, {}, []]) assert.equal(readFormat(stored), "class");
});

test("pick falls back to class and says so", () => {
  const layer = { class: "z-popover", variable: "var(--z-popover)" };
  assert.deepEqual(pick(layer, "variable"), { format: "variable", text: "var(--z-popover)" });
  assert.deepEqual(pick(layer, "hex"), { format: "class", text: "z-popover" });
});

test("nextFormat wraps and skips formats a page lacks", () => {
  const offered = ["class", "variable", "swift"];
  assert.equal(nextFormat("class", offered, 1), "variable");
  assert.equal(nextFormat("swift", offered, 1), "class");
  assert.equal(nextFormat("class", offered, -1), "swift");
  // The stored choice is one this page doesn't offer: start from the first.
  assert.equal(nextFormat("hex", ["class", "variable"], 1), "class");
  assert.equal(nextFormat("hex", ["class", "variable"], -1), "variable");
});

test("the message names what was copied", () => {
  assert.equal(copyMessage("copied", "bg-persimmon-500"), "Copied bg-persimmon-500");
});

test("a refused clipboard says how to go on", () => {
  assert.equal(copyMessage("failed", "bg-persimmon-500"), "Copy failed. Select the text and copy it yourself.");
});

test("a long copy is named by its first line, so the announcement stays short", () => {
  assert.equal(copyMessage("copied", '<button type="button" class="btn">Save</button>\n<button>Cancel</button>'), "Copied 2 lines");
  assert.equal(copyMessage("copied", "x".repeat(200)), "Copied 200 characters");
});
