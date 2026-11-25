import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { advanceOf, codePoints, measurements, readTables } from "../scripts/lib/font-file.ts";

const font = (name: string) => fileURLToPath(new URL(`../fonts/${name}`, import.meta.url));
const FAMILIES = ["Argon", "Krypton", "Neon", "Radon", "Xenon"];

test("reads the characters of a WOFF2 and of a WOFF alike", () => {
  const woff2 = codePoints(font("MonaspaceNeonVariable.woff2"));
  assert.equal(woff2.length, 487);
  assert.deepEqual(codePoints(font("MonaspaceNeonVariable.woff")), woff2);
  assert.ok(woff2.includes(0x41) && woff2.includes(0x2192));
  assert.ok(!woff2.includes(0x3bb) && !woff2.includes(0x2318));
  assert.deepEqual(woff2, [...woff2].sort((a, b) => a - b), "the characters come in order");
});

test("reads the measurements every family shares", () => {
  for (const family of FAMILIES) {
    assert.deepEqual(measurements(font(`Monaspace${family}Variable.woff2`)), { unitsPerEm: 2000, ascent: 1565, descent: 435, lineGap: 400, useTypoMetrics: true });
    assert.deepEqual(measurements(font(`Monaspace${family}Variable.woff`)), measurements(font(`Monaspace${family}Variable.woff2`)));
    assert.equal(advanceOf(font(`Monaspace${family}Variable.woff`), 0x30), 1240);
  }
});

test("refuses a file that is not a WOFF", () => {
  assert.throws(() => readTables(fileURLToPath(new URL("../package.json", import.meta.url))), /not a WOFF/);
});

test("refuses to guess an advance it can't read", () => {
  // A character the font lacks has no advance of its own.
  assert.throws(() => advanceOf(font("MonaspaceNeonVariable.woff"), 0x3bb), /has no character U\+3BB/);
});
