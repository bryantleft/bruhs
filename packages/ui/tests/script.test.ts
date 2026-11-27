/**
 * The optional script, as far as Node can see it: that it does nothing on a server, what it exports, how it ships and
 * what it weighs. What it does on a page is held by the site's browser tests.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { leave, toast, type ToastHandle, type ToastOptions } from "../src/script/index.mjs";

const root = new URL("../", import.meta.url);
const source = readFileSync(new URL("src/script/index.mjs", root), "utf8");
const pack = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));

test("on a server it does nothing: importing it throws nothing, adds no global, and its two functions are safe to call", () => {
  const program = `
    const before = Object.getOwnPropertyNames(globalThis).sort().join();
    const script = await import(${JSON.stringify(new URL("src/script/index.mjs", root).href)});
    const handle = script.toast("Saved", { tone: "normal" });
    handle.dismiss();
    handle.dismiss();
    const left = await script.leave({});
    console.log(JSON.stringify({ same: before === Object.getOwnPropertyNames(globalThis).sort().join(), names: Object.keys(script).sort(), handle: Object.keys(handle), left: left === undefined }));
  `;
  const out = spawnSync(process.execPath, ["--input-type=module", "-e", program], { encoding: "utf8" });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(out.stderr, "");
  assert.deepEqual(JSON.parse(out.stdout), { same: true, names: ["leave", "toast"], handle: ["dismiss"], left: true });
});

test("its two functions are typed: a toast takes a tone, an icon, an action and a time, and gives back a handle", () => {
  assert.equal(typeof leave, "function");
  assert.equal(typeof toast, "function");
  const options: ToastOptions = { tone: "tone-critical", icon: "icon-warning-circle", action: { label: "Try again", run() {} }, duration: 0 };
  const handle: ToastHandle = toast("Couldn't save the scan", options);
  const nothing: void = handle.dismiss();
  assert.equal(nothing, undefined);
  // @ts-expect-error a tone is one of the theme's eleven
  toast("x", { tone: "tone-mauve" }).dismiss();
  // @ts-expect-error and it is the tone's class, written whole, so that Tailwind reads it where the app names it
  toast("x", { tone: "critical" }).dismiss();
});

test("the package offers it two ways: to a bundler by name, and to a page as one file", () => {
  assert.equal(pack.exports["./script"], "./src/script/index.mjs");
  assert.equal(pack.exports["./dist/bruhs.js"], "./dist/bruhs.js");
  assert.ok(pack.files.includes("src/") && pack.files.includes("dist/"));
  assert.match(pack.scripts.build, /node scripts\/build-script\.mjs/);
  // Its types sit beside it, where TypeScript looks for them.
  assert.ok(readFileSync(new URL("src/script/index.d.mts", root), "utf8").includes("export function toast("));
});

/** The one file a page loads, as the build has just written it. */
function shipped(): string {
  const out = spawnSync(process.execPath, [fileURLToPath(new URL("scripts/build-script.mjs", root))], { encoding: "utf8" });
  assert.equal(out.status, 0, out.stderr);
  return readFileSync(new URL("dist/bruhs.js", root), "utf8");
}

test("the one file is the module without its comments and nothing else changed, written by the build", () => {
  const file = shipped();
  // Not the build's own way of finding a comment: whole blocks and whole lines taken out of the text at once.
  const bare = (text: string) =>
    text
      .replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\n/gm, "")
      .replace(/^[ \t]*\/\/.*\n/gm, "")
      .split("\n")
      .filter((line) => line.trim());
  assert.deepEqual(bare(file), bare(source));
  // What a page downloads holds the code and one line that says where the rest is.
  const [first, ...rest] = file.split("\n");
  assert.match(first, /^\/\/ .*src\/script\/index\.mjs/);
  assert.deepEqual(rest.filter((line) => /^\s*(?:\/\/|\/\*)/.test(line)), [], "a comment is in the file a page downloads");
  assert.ok(source.split("\n").filter((line) => /^\s*(?:\/\/|\/\*)/.test(line)).length > 40, "the source has lost its comments");
});

test("the one file loads as a module and offers the same two functions", () => {
  shipped();
  const program = `
    const script = await import(${JSON.stringify(new URL("dist/bruhs.js", root).href)});
    script.toast("Saved").dismiss();
    console.log(JSON.stringify({ names: Object.keys(script).sort(), left: (await script.leave({})) === undefined }));
  `;
  const out = spawnSync(process.execPath, ["--input-type=module", "-e", program], { encoding: "utf8" });
  assert.equal(out.status, 0, out.stderr);
  assert.deepEqual(JSON.parse(out.stdout), { names: ["leave", "toast"], left: true });
});

test("the build stops at a comment it cannot be sure of, and at text that runs over lines", () => {
  const build = fileURLToPath(new URL("scripts/build-script.mjs", root));
  const run = (text: string) => spawnSync(process.execPath, [build, "--check", "-"], { encoding: "utf8", input: text });
  assert.equal(run("// a note\nconst a = 1;\n/** more */\nconst b = 2;\n").status, 0);
  // Code after the end of a block of comment would be thrown away with it.
  assert.notEqual(run("/* a note */ const a = 1;\n").status, 0);
  assert.notEqual(run("/*\n * a note\n */ const a = 1;\n").status, 0);
  // A line of a template that starts like a comment is not one.
  assert.notEqual(run("const a = `one\n// two`;\n").status, 0);
  // A block that never ends would take the rest of the file.
  assert.notEqual(run("/* a note\nconst a = 1;\n").status, 0);
});

test("it makes a toast from classes every stylesheet has, and names no class of its own that Tailwind would have to read", () => {
    // A component class is in every stylesheet that has the components. A utility is written only where Tailwind
    // reads its name in the app's own source, and it never reads this file: so a tone and an icon come in as
    // classes the app wrote, and the close button's cross is the stylesheet's.
    assert.doesNotMatch(source, /["'`](?:icon|tone)-[a-z]/, "the script names a utility that an app's Tailwind may never have written");
    for (const name of ["toaster", "toast", "btn btn-ghost btn-sm"]) assert.ok(source.includes(`"${name}"`), `the script no longer writes ${name}`);
});

test("as shipped it is 6 KB or less compressed, and depends on nothing", () => {
  const size = gzipSync(shipped(), { level: 9 }).length;
  assert.ok(size <= 6144, `the script is ${size} bytes compressed`);
  assert.doesNotMatch(source, /^\s*import\s|\bimport\(|\brequire\(/m, "the script loads something");
});

test("nothing in it runs where there is no document", () => {
  // Every use of the page at the top of the file sits behind the one question of whether there is a page.
  // A line that starts at the margin and declares nothing: the rest are inside a function or a declaration.
  const top = source.split("\n").filter((line) => /^(?!\s|export |function |async function |const |let |\/\/|\/\*|[\]})]|$)/.test(line));
  for (const line of top) assert.match(line, /^if \(HAS_PAGE/, `this line runs on import: ${line.slice(0, 80)}`);
});
