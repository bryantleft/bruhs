// Theme and contrast steps, and reading what a browser remembered. Plain JavaScript, so `astro check` leaves it alone.
import assert from "node:assert/strict";
import { test } from "node:test";
import { CONTRAST_KEY, FORMAT_KEY, KEYS_KEY, nextContrast, nextTheme, readContrast, readTheme, remember, remembered, THEME_KEY } from "../src/site/appearance.ts";

test("the four things a browser remembers have their own keys", () => {
  assert.deepEqual([THEME_KEY, CONTRAST_KEY, FORMAT_KEY, KEYS_KEY], ["bruhs-theme", "bruhs-contrast", "bruhs-format", "bruhs-single-keys"]);
});

test("readTheme keeps the three themes and turns anything else dark", () => {
  for (const theme of ["dark", "light", "system"]) assert.equal(readTheme(theme), theme);
  for (const stored of ["purple", "Light", "", null, undefined, 1, {}]) assert.equal(readTheme(stored), "dark");
});

test("readContrast keeps the two overrides and reads anything else as none", () => {
  assert.equal(readContrast("more"), "more");
  assert.equal(readContrast("standard"), "standard");
  for (const stored of ["high", "", null, undefined, true]) assert.equal(readContrast(stored), null);
});

test("nextTheme cycles dark, light, system", () => {
  assert.deepEqual([nextTheme("dark"), nextTheme("light"), nextTheme("system")], ["light", "system", "dark"]);
});

test("the contrast toggle turns it on when the system is standard", () => {
  assert.equal(nextContrast(null, false), "more");
  assert.equal(nextContrast("standard", false), "more");
});

test("the toggle turns it off when the system asks for more", () => {
  assert.equal(nextContrast(null, true), "standard");
  assert.equal(nextContrast("more", true), "standard");
});

test("the toggle leaves no override when it returns to the system's choice", () => {
  assert.equal(nextContrast("more", false), null);
  assert.equal(nextContrast("standard", true), null);
});

test("remembered returns null when storage is missing or throws", () => {
  assert.equal(remembered(undefined, THEME_KEY), null);
  assert.equal(remembered({ getItem: () => { throw new Error("blocked"); } }, THEME_KEY), null);
  assert.equal(remembered({ getItem: (key) => (key === THEME_KEY ? "light" : null) }, THEME_KEY), "light");
});

test("remember sets a value, removes a null, and survives a storage that throws", () => {
  const held = new Map();
  const storage = { setItem: (key, value) => held.set(key, value), removeItem: (key) => held.delete(key) };
  remember(storage, THEME_KEY, "light");
  assert.equal(held.get(THEME_KEY), "light");
  remember(storage, THEME_KEY, null);
  assert.equal(held.has(THEME_KEY), false);
  assert.doesNotThrow(() => remember({ setItem: () => { throw new Error("full"); }, removeItem: () => { throw new Error("blocked"); } }, THEME_KEY, "light"));
  assert.doesNotThrow(() => remember(undefined, THEME_KEY, "light"));
});
