import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { parseTheme, readTheme } from "../scripts/lib/theme.ts";

describe("readTheme", () => {
  const theme = readTheme();
  test("reads every literal colour in source order", () => {
    assert.equal(theme.colors.size, 102);
    assert.equal([...theme.colors.keys()][0], "bruh-eye");
    assert.deepEqual(theme.colors.get("lychee-500"), { value: "oklch(0.589 0.173 25.0)", oklch: { l: 0.589, c: 0.173, h: 25 } });
  });
  test("leaves out aliases", () => {
    assert.equal(theme.colors.has("lychee"), false);
  });
  test("reads radii, durations and easings as written", () => {
    assert.deepEqual(theme.radius, { seed: "0.25rem", grape: "0.5rem", lychee: "0.875rem", mango: "1.375rem", pomelo: "2.25rem", orb: "9999px" });
    assert.deepEqual(theme.duration, { blink: "80ms", fast: "150ms", standard: "250ms", slow: "400ms", bloom: "600ms" });
    assert.deepEqual(theme.ease, {
      standard: "cubic-bezier(0.2, 0, 0, 1)",
      entrance: "cubic-bezier(0, 0, 0, 1)",
      exit: "cubic-bezier(0.23, 1, 0.32, 1)",
      bloom: "cubic-bezier(0.34, 1.56, 0.64, 1)",
    });
  });
});

describe("parseTheme", () => {
  test("stops at a colour it can't read, by name", () => {
    // Skipped without a word, the token would be missing from every file written from the theme.
    for (const value of ["oklch(50% 0.1 20)", "oklch(0.5 0.1 20 / 0.5)", "oklch(0.5 0.1 20deg)", "#ff8800", "rgb(255 136 0)"]) {
      assert.throws(
        () => parseTheme(`@theme { --color-a-500: oklch(0.5 0.1 20); --color-guava-500: ${value}; }`),
        (error: Error) => error.message.includes("--color-guava-500") && error.message.includes(value) && error.message.includes("oklch(L C H)"),
        value,
      );
    }
  });
  test("leaves out a colour the theme unsets", () => {
    assert.deepEqual([...parseTheme("@theme { --color-a-500: oklch(0.5 0.1 20); --color-b-500: initial; }").colors.keys()], ["a-500"]);
  });
  test("ignores a token outside @theme and one that isn't a literal", () => {
    const theme = parseTheme("@theme { --color-a-500: oklch(0.5 0.1 20); --color-a: var(--color-a-500); --duration-fast: 150ms; --transition-duration-fast: var(--duration-fast); }\n:root { --color-b-500: oklch(0.6 0.1 20); }");
    assert.deepEqual([...theme.colors.keys()], ["a-500"]);
    assert.deepEqual(theme.duration, { fast: "150ms" });
  });
});
