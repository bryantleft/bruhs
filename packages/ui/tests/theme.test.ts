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
  test("reads every type role with its family", () => {
    assert.equal(Object.keys(theme.type).length, 21);
    assert.deepEqual(theme.type["display-lg"], { size: "clamp(2.5rem, 4vw + 1rem, 4.5rem)", lineHeight: "1.1", weight: "300", tracking: "-0.025em", family: "krypton" });
    assert.equal(theme.type.eyebrow.family, "argon");
    for (const [name, role] of Object.entries(theme.type)) assert.ok(role.family in theme.font, `text-${name} names the family ${role.family}`);
  });
  test("reads the five families and the seven layers", () => {
    assert.deepEqual(theme.font, {
      argon: "MonaspaceArgonVariable",
      krypton: "MonaspaceKryptonVariable",
      neon: "MonaspaceNeonVariable",
      radon: "MonaspaceRadonVariable",
      xenon: "MonaspaceXenonVariable",
    });
    assert.deepEqual(theme.layer, { raised: 10, sticky: 20, overlay: 40, modal: 50, popover: 60, toast: 70, tooltip: 80 });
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
  test("stops at a type role it can't read, by name", () => {
    // A role that named a family the theme lacks would print a font nobody ships.
    const role = (family: string, more = "") => `@theme { --font-neon: "N"; }\n@utility text-odd { font-size: 1rem; line-height: 1.5; font-weight: 400; letter-spacing: 0; ${more}font-family: var(--font-${family}), monospace; }`;
    assert.deepEqual(parseTheme(role("neon")).type, { odd: { size: "1rem", lineHeight: "1.5", weight: "400", tracking: "0", family: "neon" } });
    assert.throws(() => parseTheme(role("argon")), /text-odd.*argon/);
    assert.throws(() => parseTheme(`@theme { --font-neon: "N"; }\n@utility text-odd { font-family: var(--font-neon); }`), /text-odd.*font-size/);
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
