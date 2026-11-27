import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { lintFile, SEPARATORS, swiftFiles, THEME_RULES } from "../scripts/lib/lint-native.mjs";

const root = mkdtempSync(path.join(tmpdir(), "bruhs-lint-native-"));
after(() => rmSync(root, { recursive: true, force: true }));
let made = 0;
/** A Swift file of the given lines, in a folder of its own, and its findings under the theme's rules. */
function lint(lines: string[], name = "View.swift"): string[] {
  const folder = path.join(root, String(made++));
  mkdirSync(folder);
  const file = path.join(folder, name);
  writeFileSync(file, `${lines.join("\n")}\n`);
  return lintFile(file, [...THEME_RULES, SEPARATORS]);
}

describe("the theme's native rules", () => {
  const cases: [string, RegExp][] = [
    ["ProgressView()", /skeleton/],
    [".tint(.accentColor)", /BruhsColor\.accent/],
    ["Color.red", /BruhsColor role/],
    [".foregroundStyle(.green)", /BruhsColor role/],
    ["NSColor.systemBlue", /BruhsPalette/],
    [".font(.largeTitle)", /toolbar/],
    [".font(.headline)", /BruhsType/],
    [".font(.system(size: 12))", /BruhsType/],
    ['Text("Peak · 40%")', /BruhsBadge/],
    ['Text("1\\u{2013}2")', /"to"/],
  ];
  for (const [code, fix] of cases) {
    test(`fails ${code}, and says what to write`, () => {
      const [finding, ...rest] = lint([`let x = ${code}`]);
      assert.equal(rest.length, 0);
      assert.match(finding, /View\.swift:1 {2}"/);
      assert.match(finding, fix);
    });
  }

  test("passes the theme's own colors and type", () => {
    assert.deepEqual(lint(["Text(name).font(BruhsType.body).foregroundStyle(BruhsColor.textSecondary)", "let x = BruhsPalette.lychee500"]), []);
  });

  test("lets a comment use a dash, and an ignore comment silence the next line or its own", () => {
    assert.deepEqual(lint(["// A dash — in a comment", "// bruhs-native-ignore: the system's own sheet", "let x = Color.red", "let y = Color.blue // bruhs-native-ignore"]), []);
  });

  test("lets the file that holds the type roles name system fonts", () => {
    assert.deepEqual(lint([".font(.system(size: 12))"], "Type.swift"), []);
    assert.deepEqual(lint([".font(.system(size: 12))"], "Theme.swift"), []);
  });
});

describe("the files it reads", () => {
  test("are the Swift files under a folder, and never the generated tokens", () => {
    const folder = path.join(root, "files");
    mkdirSync(path.join(folder, "Nested"), { recursive: true });
    for (const name of ["A.swift", "Nested/B.swift", "BruhsTokens.swift", "notes.md"]) writeFileSync(path.join(folder, name), "\n");
    assert.deepEqual([...swiftFiles(folder)].map((file) => path.relative(folder, file)).sort(), ["A.swift", "Nested/B.swift"]);
  });
});

describe("bruhs-theme-lint-native", () => {
  const command = fileURLToPath(new URL("../scripts/lint-native.mjs", import.meta.url));
  const run = (...folders: string[]) => spawnSync(process.execPath, [command, ...folders], { encoding: "utf8" });

  test("fails a folder with a finding, naming the place, and passes a clean one and an empty one", () => {
    const dirty = path.join(root, "dirty");
    const clean = path.join(root, "clean");
    const empty = path.join(root, "empty");
    for (const folder of [dirty, clean, empty]) mkdirSync(folder);
    writeFileSync(path.join(dirty, "View.swift"), "let x = Color.red\n");
    writeFileSync(path.join(clean, "View.swift"), "let x = BruhsColor.accent\n");
    const failed = run(dirty);
    assert.equal(failed.status, 1);
    assert.match(failed.stderr, /View\.swift:1 {2}"Color\.red"/);
    assert.equal(run(clean, empty).status, 0);
  });

  test("lints the theme's own Swift package clean", () => {
    const out = run(fileURLToPath(new URL("../../swift/Sources", import.meta.url)));
    assert.equal(out.status, 0, out.stderr);
  });

  test("asks for a folder", () => {
    const out = run();
    assert.equal(out.status, 2);
    assert.match(out.stderr, /Usage: bruhs-theme-lint-native <folder>/);
  });
});
