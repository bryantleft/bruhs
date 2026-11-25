import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

test("the commands run from an installed copy, where Node refuses the package's TypeScript", () => {
  // Under node_modules Node won't strip types, so an installed copy runs the writers compiled into dist/tokens.
  const pkg = fileURLToPath(new URL("..", import.meta.url));
  const manifest = JSON.parse(readFileSync(path.join(pkg, "package.json"), "utf8"));
  assert.match(manifest.scripts.build, /tsc -p tsconfig\.build\.json/, "the build doesn't compile the token writers");
  assert.ok(manifest.files.includes("dist/"), "the compiled writers aren't packed");
  const root = mkdtempSync(path.join(tmpdir(), "bruhs-theme-installed-"));
  try {
    const installed = path.join(root, "node_modules", "@bruhs", "theme");
    mkdirSync(installed, { recursive: true });
    for (const entry of ["package.json", "scripts", "src"]) cpSync(path.join(pkg, entry), path.join(installed, entry), { recursive: true });
    const compiled = spawnSync(path.join(pkg, "node_modules", ".bin", "tsc"), ["-p", "tsconfig.build.json", "--outDir", path.join(installed, "dist", "tokens")], { cwd: pkg, encoding: "utf8" });
    assert.equal(compiled.status, 0, `the token writers didn't compile: ${compiled.stdout}${compiled.stderr}`);
    const run = (from: string, name: string, args: readonly string[]) => spawnSync(process.execPath, [path.join(from, "scripts", name), ...args], { cwd: root, encoding: "utf8" });
    for (const [name, args] of [["tokens.mjs", ["palette-ts", "palette.ts"]], ["tokens.mjs", ["json", "tokens.json"]], ["swift-tokens.mjs", ["Tokens.swift"]]] as const) {
      const file = path.join(root, args[args.length - 1]);
      const fromInstalled = run(installed, name, args);
      assert.equal(fromInstalled.status, 0, `${name} ${args.join(" ")} from an installed copy: ${fromInstalled.stderr}`);
      const written = readFileSync(file, "utf8");
      // The checkout's own writers agree with what the installed copy wrote.
      assert.equal(run(pkg, name, [...args, "--check"]).status, 0, `${name} ${args.join(" ")} wrote something else from an installed copy`);
      assert.ok(written.length > 1000, `${name} wrote almost nothing`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
