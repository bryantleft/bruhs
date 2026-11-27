import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { emitPaletteTs } from "../scripts/lib/emit-palette-ts.ts";
import { emitReactNative } from "../scripts/lib/emit-react-native.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { semanticColors } from "../src/lib/semantic.ts";

const folder = mkdtempSync(path.join(tmpdir(), "bruhs-react-native-"));
after(() => rmSync(folder, { recursive: true, force: true }));

/** The module as an app would import it: written to a file and loaded, so what is tested is what the app gets. */
async function loaded(): Promise<Record<string, any>> {
  const file = path.join(folder, `tokens-${Math.random().toString(36).slice(2)}.ts`);
  writeFileSync(file, emitReactNative(readTheme()));
  return import(pathToFileURL(file).href);
}

const tokens = JSON.parse(readFileSync(new URL("../src/lib/tokens.json", import.meta.url), "utf8"));
const hexOf = (name: string): string => tokens.colors[name].hex;

describe("the React Native module", () => {
  test("holds the palette with the values palette-ts writes", async () => {
    const { palette } = await loaded();
    const file = path.join(folder, "palette.ts");
    writeFileSync(file, emitPaletteTs(readTheme()));
    const { palette: alone } = await import(pathToFileURL(file).href);
    assert.deepEqual(palette, alone);
  });

  test("holds every public role in all four appearances, as a color React Native draws", async () => {
    const { roles } = await loaded();
    assert.deepEqual(Object.keys(roles), ["dark", "light", "darkContrast", "lightContrast"]);
    const visible = Object.entries(semanticColors).filter(([, role]) => !("internal" in role && role.internal)).map(([name]) => name);
    for (const appearance of Object.keys(roles)) {
      assert.deepEqual(Object.keys(roles[appearance]), visible, appearance);
      for (const [name, color] of Object.entries(roles[appearance])) assert.match(color as string, /^#[0-9a-f]{6}$|^rgba\(\d{1,3}, \d{1,3}, \d{1,3}, (0|1|0\.\d+)\)$/, `${appearance} ${name}`);
    }
  });

  test("writes a token as its hex, a mixed role as a hex, and a token at an alpha as rgba", async () => {
    const { roles } = await loaded();
    assert.equal(roles.dark.canvas, hexOf("longan-950"));
    assert.equal(roles.light.canvas, hexOf("longan-50"));
    assert.match(roles.dark.surfaceFloating, /^#[0-9a-f]{6}$/);
    assert.notEqual(roles.dark.surfaceFloating, hexOf("longan-800"));
    const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hexOf("rambutan-100").slice(at, at + 2), 16));
    assert.equal(roles.dark.hairline, `rgba(${r}, ${g}, ${b}, 0.1)`);
    assert.equal(roles.darkContrast.hairline, `rgba(${r}, ${g}, ${b}, 0.25)`);
  });

  test("gives an appearance with increased contrast the plain value where the role has no other", async () => {
    const { roles } = await loaded();
    const plain = Object.entries(semanticColors).find(([, role]) => !("darkHighContrast" in role) && !("internal" in role && role.internal))?.[0];
    assert.ok(plain);
    assert.equal(roles.darkContrast[plain], roles.dark[plain]);
  });

  test("holds the radii in points, the motion in milliseconds and Bézier numbers, and the font names", async () => {
    const { radius, motion, fonts } = await loaded();
    assert.deepEqual(radius, { seed: 4, grape: 8, lychee: 14, mango: 22, pomelo: 36, orb: 9999 });
    assert.deepEqual(motion.duration, { blink: 80, fast: 150, standard: 250, slow: 400, bloom: 600 });
    assert.equal(motion.ease.standard.length, 4);
    assert.ok(motion.ease.standard.every((n: unknown) => typeof n === "number"));
    assert.equal(fonts.neon, "MonaspaceNeonVariable");
  });

  test("imports nothing, so Metro has nothing to resolve", () => {
    assert.doesNotMatch(emitReactNative(readTheme()), /^\s*import /m);
  });
});

describe("bruhs-theme-tokens react-native", () => {
  test("writes the module and checks it", () => {
    const command = fileURLToPath(new URL("../scripts/tokens.mjs", import.meta.url));
    const file = path.join(folder, "bruhs.ts");
    assert.equal(spawnSync(process.execPath, [command, "react-native", file], { encoding: "utf8" }).status, 0);
    assert.equal(spawnSync(process.execPath, [command, "react-native", file, "--check"], { encoding: "utf8" }).status, 0);
    writeFileSync(file, "stale\n");
    assert.equal(spawnSync(process.execPath, [command, "react-native", file, "--check"], { encoding: "utf8" }).status, 1);
  });
});
