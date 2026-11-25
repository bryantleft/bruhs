import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = (name: string) => fileURLToPath(new URL(`../scripts/${name}`, import.meta.url));

/** Runs commands in an empty folder of their own, then removes it. */
function inFolder<T>(body: (run: (name: string, args: readonly string[]) => { status: number | null; stderr: string }, folder: string) => T): T {
  const folder = mkdtempSync(path.join(tmpdir(), "bruhs-theme-cli-"));
  try {
    return body((name, args) => {
      const { status, stderr } = spawnSync(process.execPath, [script(name), ...args], { cwd: folder, encoding: "utf8" });
      return { status, stderr };
    }, folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test("bruhs-theme-tokens refuses a flag it doesn't know and writes nothing", () => {
  // A mistyped --check must not become the name of the file to write: the check would pass without checking.
  for (const args of [["json", "--chekc"], ["palette-ts", "palette.ts", "--chekc"], ["palette-ts", "--chekc", "--check"], ["swift", "--check"]]) {
    inFolder((run, folder) => {
      const out = run("tokens.mjs", args);
      assert.equal(out.status, 2, args.join(" "));
      assert.match(out.stderr, /^usage: bruhs-theme-tokens/, args.join(" "));
      assert.deepEqual(readdirSync(folder), [], args.join(" "));
    });
  }
});

test("bruhs-theme-tokens writes a named file, then checks it without changing it", () => {
  inFolder((run, folder) => {
    assert.equal(run("tokens.mjs", ["palette-ts", "palette.ts"]).status, 0);
    assert.deepEqual(readdirSync(folder), ["palette.ts"]);
    assert.equal(run("tokens.mjs", ["palette-ts", "palette.ts", "--check"]).status, 0);
    writeFileSync(path.join(folder, "palette.ts"), "stale\n");
    const drifted = run("tokens.mjs", ["palette-ts", "palette.ts", "--check"]);
    assert.equal(drifted.status, 1);
    assert.equal(readFileSync(path.join(folder, "palette.ts"), "utf8"), "stale\n");
  });
});

test("bruhs-theme-swift refuses a flag where the file belongs and writes nothing", () => {
  for (const args of [["--check"], ["--chekc"], ["Tokens.swift", "--chekc"]]) {
    inFolder((run, folder) => {
      const out = run("swift-tokens.mjs", args);
      assert.equal(out.status, 2, args.join(" "));
      assert.match(out.stderr, /^usage: bruhs-theme-swift/, args.join(" "));
      assert.deepEqual(readdirSync(folder), [], args.join(" "));
    });
  }
});

test("a drifted file's message names a command that puts it right, from the same folder", () => {
  for (const [name, args] of [["tokens.mjs", ["palette-ts", "palette.ts"]], ["swift-tokens.mjs", ["Tokens.swift"]]] as const) {
    inFolder((run, folder) => {
      const file = path.join(folder, args[args.length - 1]);
      writeFileSync(file, "stale\n");
      const drifted = run(name, [...args, "--check"]);
      assert.equal(drifted.status, 1, name);
      const hint = drifted.stderr.match(/Run `([^`]+)`/)?.[1];
      assert.ok(hint, `${name} names no command: ${drifted.stderr}`);
      assert.equal(spawnSync(hint, { cwd: folder, shell: true, encoding: "utf8" }).status, 0, `${name}: ${hint}`);
      assert.equal(run(name, [...args, "--check"]).status, 0, name);
    });
  }
});
