import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { brandPlan, isCurrent, loadRenderer, sourceHash, sourceOf, stamp, stampOf } from "../scripts/lib/brand-files.ts";
import { appIconSvg, bruhSvg, icoOf, webManifest } from "../src/lib/brand.ts";

const paths = (plan: { path: string }[]) => plan.map((entry) => entry.path);
const png = (): Uint8Array => {
  // The smallest PNG there is: a signature, an IHDR and an IEND. Enough for a stamp to go in and come out.
  const hex = "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000049454e44ae426082";
  return Uint8Array.from(Buffer.from(hex, "hex"));
};

describe("what an app gets", () => {
  test("every app: two favicons, three app icons and a manifest", () => {
    assert.deepEqual(paths(brandPlan({ name: "Domains" })), ["favicon.svg", "favicon.ico", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "manifest.webmanifest"]);
  });

  test("the favicons are the small cut, the app icons the Bruh on its ground, the manifest the app's", () => {
    const plan = brandPlan({ name: "Domains" });
    const at = (file: string) => plan.find((entry) => entry.path === file)!;
    assert.deepEqual(at("favicon.svg"), { path: "favicon.svg", text: bruhSvg({ cut: "small" }) });
    assert.deepEqual(at("favicon.ico"), { path: "favicon.ico", svg: bruhSvg({ cut: "small" }), width: 32, ico: true });
    assert.deepEqual(at("apple-touch-icon.png"), { path: "apple-touch-icon.png", svg: appIconSvg(180), width: 180 });
    assert.deepEqual(at("icon-512.png"), { path: "icon-512.png", svg: appIconSvg(512), width: 512 });
    assert.deepEqual(at("manifest.webmanifest"), { path: "manifest.webmanifest", text: webManifest({ name: "Domains" }) });
  });

  test("with logos: each expression in both cuts", () => {
    const plan = brandPlan({ name: "Bruhs", logos: true });
    assert.deepEqual(paths(plan).filter((file) => file.startsWith("bruhs/")), ["bruhs/left.svg", "bruhs/original.svg", "bruhs/right.svg", "bruhs/left-small.svg", "bruhs/original-small.svg", "bruhs/right-small.svg"]);
    assert.deepEqual(plan.find((entry) => entry.path === "bruhs/right-small.svg"), { path: "bruhs/right-small.svg", text: bruhSvg({ variant: "right", cut: "small" }) });
  });

  test("with a card: a 1200px PNG, known by what it is drawn from rather than by satori's output", () => {
    const plan = brandPlan({ name: "Bruhs" }, "card inputs");
    assert.deepEqual(plan.at(-1), { path: "card.png", card: "card inputs", width: 1200 });
  });
});

describe("a PNG's stamp", () => {
  test("says which drawing the PNG was rendered from, and leaves the PNG one", () => {
    const stamped = stamp(png(), "<svg/>");
    assert.equal(stampOf(stamped), sourceHash("<svg/>"));
    assert.deepEqual([...stamped.slice(0, 8)], [...png().slice(0, 8)]);
    assert.deepEqual([...stamped.slice(-12)], [...png().slice(-12)], "IEND stays last");
  });

  test("is read through an ICO too", () => {
    assert.equal(stampOf(icoOf([{ size: 32, data: stamp(png(), "<svg/>") }])), sourceHash("<svg/>"));
  });

  test("is missing from a PNG nobody stamped", () => {
    assert.equal(stampOf(png()), undefined);
  });

  test("is missing from a file that is empty or cut short, which is then not current", () => {
    assert.equal(stampOf(new Uint8Array(0)), undefined);
    assert.equal(stampOf(png().slice(0, 10)), undefined);
    assert.equal(stampOf(Uint8Array.from([0, 0, 1, 0, 1, 0])), undefined, "an ICO header with no entry");
  });

  test("covers the size a drawing is rendered at, so an icon drawn at another size is not current", () => {
    const entry = { path: "favicon.ico", svg: "<svg/>", width: 32, ico: true } as const;
    assert.equal(isCurrent(entry, stamp(png(), sourceOf(entry))), true);
    assert.equal(isCurrent(entry, stamp(png(), sourceOf({ ...entry, width: 16 }))), false);
  });
});

describe("the renderer", () => {
  test("missing, it says what to install in one line", async () => {
    const missing = Object.assign(new Error("Cannot find package '@resvg/resvg-js'"), { code: "ERR_MODULE_NOT_FOUND" });
    await assert.rejects(() => loadRenderer(() => Promise.reject(missing)), { message: "bruhs-theme-brand draws its PNGs with @resvg/resvg-js. Add it to the app's development dependencies." });
  });
});

describe("the command", () => {
  const command = fileURLToPath(new URL("../scripts/brand.mjs", import.meta.url));
  const folder = mkdtempSync(path.join(tmpdir(), "bruhs-brand-"));
  after(() => rmSync(folder, { recursive: true, force: true }));
  const run = (...args: string[]) => spawnSync(process.execPath, [command, folder, "--name", "Domains", ...args], { encoding: "utf8" });

  test("writes an app's files, which then pass its check, beside files of the app's own", () => {
    writeFileSync(path.join(folder, "robots.txt"), "User-agent: *\n");
    const wrote = run();
    assert.equal(wrote.status, 0, wrote.stderr);
    const checked = run("--check");
    assert.equal(checked.status, 0, checked.stderr);
    const ico = readFileSync(path.join(folder, "favicon.ico"));
    assert.deepEqual([ico.readUInt16LE(2), ico.readUInt16LE(4), ico[6]], [1, 1, 32]);
    assert.equal(readFileSync(path.join(folder, "apple-touch-icon.png")).readUInt32BE(16), 180, "the PNG is 180 wide");
  });

  test("fails a check on a file changed by hand or gone, naming them and the command that writes them", () => {
    writeFileSync(path.join(folder, "favicon.svg"), "<svg/>");
    rmSync(path.join(folder, "icon-192.png"));
    const checked = run("--check");
    assert.equal(checked.status, 1);
    assert.match(checked.stderr, /favicon\.svg, icon-192\.png/);
    assert.match(checked.stderr, /bruhs-theme-brand .* --name Domains/);
  });

  test("fails a check on an app icon drawn from an older drawing", () => {
    run();
    writeFileSync(path.join(folder, "icon-512.png"), stamp(png(), "<svg>older</svg>"));
    const checked = run("--check");
    assert.equal(checked.status, 1);
    assert.match(checked.stderr, /icon-512\.png/);
  });

  test("checks a card with neither satori nor resvg to hand, and fails one whose line changed", () => {
    const card = (...args: string[]) => run("--card", "A line.", ...args);
    assert.equal(card().status, 0);
    // A hook that makes both packages missing, as on a machine that only checks.
    const blocked = `data:text/javascript,${encodeURIComponent("import { registerHooks } from 'node:module'; registerHooks({ resolve(specifier, context, next) { if (/^(satori|@resvg\\/)/.test(specifier)) throw Object.assign(new Error('blocked: ' + specifier), { code: 'ERR_MODULE_NOT_FOUND' }); return next(specifier, context); } });")}`;
    const checked = spawnSync(process.execPath, ["--import", blocked, command, folder, "--name", "Domains", "--card", "A line.", "--check"], { encoding: "utf8" });
    assert.equal(checked.status, 0, checked.stderr);
    const changed = run("--card", "Another line.", "--check");
    assert.equal(changed.status, 1);
    assert.match(changed.stderr, /card\.png/);
  });

  test("asks for a folder and a name", () => {
    const bare = spawnSync(process.execPath, [command], { encoding: "utf8" });
    assert.equal(bare.status, 2);
    assert.match(bare.stderr, /Usage: bruhs-theme-brand <folder> --name <name>/);
  });

  test("takes no flag as the value of another", () => {
    for (const args of [["--name", "--check"], ["--name", "Domains", "--card"], ["--name", "Domains", "--card", "--check"]]) {
      const out = spawnSync(process.execPath, [command, folder, ...args], { encoding: "utf8" });
      assert.equal(out.status, 2, args.join(" "));
      assert.match(out.stderr, /Usage: bruhs-theme-brand/);
    }
  });

  test("names an icon that is empty as not current, with no stack", () => {
    run();
    writeFileSync(path.join(folder, "icon-192.png"), "");
    const checked = run("--check");
    assert.equal(checked.status, 1);
    assert.match(checked.stderr, /: icon-192\.png\./);
    assert.doesNotMatch(checked.stderr, /\n\s+at /);
  });
});

describe("the guide", () => {
  const guide = readFileSync(new URL("../AGENTS.md", import.meta.url), "utf8");
  const section = guide.slice(guide.indexOf("### Files for an app"), guide.indexOf("### Rules", guide.indexOf("### Files for an app")));

  test("lists every file an app gets, and no other", () => {
    const listed = [...section.matchAll(/^\| (`[^|]+`) \|/gm)].flatMap(([, cell]) => [...cell.matchAll(/`([^`]+)`/g)].map(([, file]) => file)).filter((file) => file !== "File");
    assert.deepEqual(listed, paths(brandPlan({ name: "Domains" })));
  });

  test("links them in the order the apps do: the ICO first, with its size", () => {
    const links = [...section.matchAll(/<link rel="([^"]+)" href="([^"]+)"/g)].map(([, rel, href]) => `${rel} ${href}`);
    assert.deepEqual(links, ["icon /favicon.ico", "icon /favicon.svg", "apple-touch-icon /apple-touch-icon.png", "manifest /manifest.webmanifest"]);
    assert.match(section, /<link rel="icon" href="\/favicon\.ico" sizes="32x32" \/>/);
  });
});
