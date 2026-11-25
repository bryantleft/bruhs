import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { contrast, fromRgb, mix, over, parseColorTokens, toClippedHex, toHex, toRgb } from "../src/lib/oklch.ts";

const tokens = parseColorTokens(readFileSync(new URL("../src/styles/index.css", import.meta.url), "utf8"));
const t = (name: string) => tokens.get(name)!;
const close = (actual: number, expected: number, within: number) => assert.ok(Math.abs(actual - expected) <= within, `${actual} is not within ${within} of ${expected}`);

describe("mix", () => {
  test("returns either end at weight 0 and 1", () => {
    close(mix(t("longan-800"), t("longan-700"), 0).l, 0.265, 1e-9);
    close(mix(t("longan-800"), t("longan-700"), 1).l, 0.477, 1e-9);
  });
  test("interpolates in OKLab", () => {
    const floating = mix(t("longan-800"), t("longan-700"), 0.1);
    close(floating.l, 0.2862, 1e-4);
    close(floating.c, 0.0125, 1e-4);
    assert.equal(toHex(floating), "#2f2924");
  });
});

describe("fromRgb", () => {
  test("inverts toRgb for an sRGB colour", () => {
    const back = fromRgb(toRgb(t("pandan-500"), "srgb"));
    close(back.l, 0.665, 1e-4);
    close(back.c, 0.139, 1e-4);
    close(back.h, 130.24, 0.01);
  });
});

describe("over", () => {
  test("paints an alpha colour as a browser does", () => {
    assert.equal(toHex(over(t("rambutan-100"), 0.1, t("longan-950"))), "#2b2723");
  });
  test("gives the contrast of text on a tinted surface", () => {
    const floating = mix(t("longan-800"), t("longan-700"), 0.1);
    assert.equal(contrast(t("rambutan-500"), over(t("rambutan-100"), 0.05, floating)).toFixed(2), "4.58");
    assert.equal(contrast(t("persimmon-200"), over(t("persimmon-500"), 0.16, t("longan-950"))).toFixed(2), "11.04");
  });
});

describe("hex", () => {
  test("toHex fits chroma into sRGB", () => {
    assert.equal(toHex(t("persimmon-500")), "#da7825");
    assert.equal(toHex(t("lychee-500")), "#d04745");
  });
  test("toClippedHex matches Outside's palette", () => {
    assert.equal(toClippedHex(t("bruh-eye")), "#0a0a0a");
    assert.equal(toClippedHex(t("bruh-mouth")), "#ec6055");
    assert.equal(toClippedHex(t("bruh-base")), "#fada5e");
    assert.equal(toClippedHex(t("dragonfruit-50")), "#fff0f8");
  });
});
