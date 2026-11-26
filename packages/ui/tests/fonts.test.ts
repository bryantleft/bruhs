import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { codePoints } from "../scripts/lib/font-file.ts";

const fonts = fileURLToPath(new URL("../fonts", import.meta.url));
const script = fileURLToPath(new URL("../scripts/copy-fonts.mjs", import.meta.url));
const sources = JSON.parse(readFileSync(path.join(fonts, "SOURCES.json"), "utf8")) as {
  releases: Record<string, { archive: string; archiveSha256: string; compared: string }>;
  files: Record<string, { release: string; from: string; sha256: string }>;
};

const sha256Of = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");
/** Every file under a folder, as a path from it with forward slashes. */
function filesUnder(dir: string, from = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    const file = path.join(dir, name);
    return statSync(file).isDirectory() ? filesUnder(file, from) : [path.relative(from, file).split(path.sep).join("/")];
  });
}

test("every font file is listed with the checksum it has", () => {
  const listed = Object.keys(sources.files).sort();
  assert.deepEqual(filesUnder(fonts).filter((file) => file !== "SOURCES.json").sort(), listed);
  for (const [file, { sha256, release }] of Object.entries(sources.files)) {
    assert.equal(sha256Of(path.join(fonts, file)), sha256, `${file} is not the file ${release} released`);
    assert.ok(release in sources.releases, `${file} names a release the list doesn't have`);
  }
});

test("each release was compared with its archive", () => {
  for (const [tag, release] of Object.entries(sources.releases)) {
    assert.match(release.archiveSha256, /^[0-9a-f]{64}$/, tag);
    assert.match(release.compared, /^\d{4}-\d{2}-\d{2}$/, `${tag} has no date it was compared on`);
  }
});

test("the extended files are the 1.400 release's own", () => {
  assert.equal(sources.files["extended/MonaspaceNeonVariable.woff2"].release, "v1.400");
  assert.equal(sources.files["extended/MonaspaceNeonVariable.woff2"].sha256, "6569968f448ae856ab5b57dff1f13b109b220ca8e3f664169e135fcb5c4f0721");
  assert.equal(codePoints(path.join(fonts, "extended/MonaspaceNeonVariable.woff2")).length, 2460);
});

test("the fonts travel with their license", () => {
  // The SIL Open Font License asks that each copy of the fonts carries the copyright notice and the license. This is
  // upstream's own LICENSE file, the same bytes at both releases.
  const file = path.join(fonts, "OFL.txt");
  assert.ok(existsSync(file), "fonts/OFL.txt is missing");
  assert.equal(sha256Of(file), "0e84e5f7dd6f05e74a00f2fb828ca43e489d954f5509ff0fa439ea18c0d35fe9");
  const text = readFileSync(file, "utf8");
  assert.match(text, /^Copyright \(c\) 2023, GitHub https:\/\/github\.com\/githubnext\/monaspace\nwith Reserved Font Name "Monaspace"/);
  assert.match(text, /SIL OPEN FONT LICENSE Version 1\.1/);
});

test("bruhs-theme-fonts copies the extended folder, and nothing on a second run", () => {
  const target = mkdtempSync(path.join(tmpdir(), "bruhs-fonts-"));
  try {
    const run = () => execFileSync(process.execPath, [script, target], { encoding: "utf8" });
    assert.match(run(), /copied 16 file\(s\)/);
    assert.ok(existsSync(path.join(target, "MonaspaceNeonVariable.woff2")));
    // The license goes wherever the fonts go.
    assert.ok(existsSync(path.join(target, "OFL.txt")), "the fonts were copied without their license");
    assert.ok(existsSync(path.join(target, "extended/MonaspaceNeonVariable.woff2")));
    assert.ok(!existsSync(path.join(target, "SOURCES.json")), "the list of sources is the package's own business");
    assert.equal(run(), "");
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});
