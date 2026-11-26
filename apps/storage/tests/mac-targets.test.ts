import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import {
  buildArchitecture,
  inPithFonts,
  macTargets,
  stagePithWeb,
  verifyArchitectures,
  verifyDeploymentTarget,
} from "../scripts/mac-targets.mjs";

describe("the fonts Pith carries", () => {
  test("are the ones in the top of the folder, which it registers by name", () => {
    assert.equal(inPithFonts("/app/public/fonts"), true);
    assert.equal(
      inPithFonts("/app/public/fonts/MonaspaceNeonVariable.woff2"),
      true,
    );
    assert.equal(inPithFonts("/app/public/fonts/extended"), false);
  });
  test("leave the extended folder out of a copy, whatever it holds", () => {
    const from = mkdtempSync(path.join(tmpdir(), "pith-fonts-"));
    const to = `${from}-copy`;
    try {
      mkdirSync(path.join(from, "extended"));
      writeFileSync(path.join(from, "MonaspaceNeonVariable.woff2"), "a");
      writeFileSync(
        path.join(from, "extended/MonaspaceNeonVariable.woff2"),
        "b",
      );
      cpSync(from, to, { recursive: true, filter: inPithFonts });
      assert.ok(existsSync(path.join(to, "MonaspaceNeonVariable.woff2")));
      assert.ok(!existsSync(path.join(to, "extended")));
    } finally {
      rmSync(from, { recursive: true, force: true });
      rmSync(to, { recursive: true, force: true });
    }
  });
});

describe("Pith's web folder", () => {
  /** A build as it is on disk: Vite copies the web app's whole public folder beside the script, every font with it. */
  function tree() {
    const root = mkdtempSync(path.join(tmpdir(), "pith-web-"));
    for (const folder of [
      "built/fonts/extended",
      "public/fonts/extended",
      "page",
    ])
      mkdirSync(path.join(root, folder), { recursive: true });
    writeFileSync(path.join(root, "built/pith.js"), "script");
    writeFileSync(path.join(root, "built/pith.css"), "styles");
    for (const from of ["built", "public"]) {
      writeFileSync(
        path.join(root, from, "fonts/MonaspaceNeonVariable.woff2"),
        "core",
      );
      writeFileSync(
        path.join(root, from, "fonts/extended/MonaspaceNeonVariable.woff2"),
        "extended",
      );
    }
    writeFileSync(path.join(root, "page/index.html"), "page");
    return {
      root,
      parts: {
        built: path.join(root, "built"),
        page: path.join(root, "page/index.html"),
        fonts: path.join(root, "public/fonts"),
        to: path.join(root, "bundle/web"),
      },
    };
  }

  test("holds the page, its script and styles, and the fonts without the extended folder", () => {
    const { root, parts } = tree();
    try {
      stagePithWeb(parts);
      assert.deepEqual(readdirSync(parts.to).sort(), [
        "fonts",
        "index.html",
        "pith.css",
        "pith.js",
      ]);
      assert.deepEqual(readdirSync(path.join(parts.to, "fonts")), [
        "MonaspaceNeonVariable.woff2",
      ]);
      assert.equal(
        readFileSync(path.join(parts.to, "index.html"), "utf8"),
        "page",
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("stops the build when the extended folder is in the bundle some other way", () => {
    const { root, parts } = tree();
    try {
      mkdirSync(path.join(parts.to, "fonts/extended"), { recursive: true });
      assert.throws(() => stagePithWeb(parts), /holds fonts\/extended/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("Mac build targets", () => {
  test("native builds follow the building process and universal builds compile both binaries", () => {
    assert.deepEqual(macTargets("native", "arm64").architectures, ["arm64"]);
    assert.deepEqual(macTargets("native", "x64").architectures, ["x86_64"]);
    const universal = macTargets("universal", "arm64");
    assert.deepEqual(universal.rustTargets, [
      "aarch64-apple-darwin",
      "x86_64-apple-darwin",
    ]);
    assert.deepEqual(universal.swiftArguments, [
      "--arch",
      "arm64",
      "--arch",
      "x86_64",
    ]);
    assert.equal(universal.deploymentTarget, "14.0");
    assert.throws(
      () => macTargets("amd64", "arm64"),
      /Unknown Pith architecture/,
    );
    assert.throws(() => macTargets("native", "riscv"), /host architecture/);
  });
  test("command-line architecture takes precedence over the environment and malformed flags fail", () => {
    assert.equal(buildArchitecture(["--release"]), "universal");
    assert.equal(buildArchitecture([]), "native");
    assert.equal(
      buildArchitecture(["--release", "--arch", "native"]),
      "native",
    );
    assert.equal(
      buildArchitecture([], { PITH_ARCH: "universal" }),
      "universal",
    );
    assert.equal(
      buildArchitecture(["--release", "--arch=x86_64"], {
        PITH_ARCH: "universal",
      }),
      "x86_64",
    );
    assert.equal(buildArchitecture(["--arch", "arm64"]), "arm64");
    assert.throws(() => buildArchitecture(["--arch"]), /needs/);
    assert.throws(() => buildArchitecture(["--arch", "--release"]), /needs/);
    assert.throws(
      () => buildArchitecture(["--arch=arm64", "--arch=universal"]),
      /only once/,
    );
  });
  test("packaging refuses an Intel scanner in a universal app and checks Sparkle's architectures", () => {
    assert.throws(
      () =>
        verifyArchitectures(
          "x86_64",
          ["arm64", "x86_64"],
          "storage-scanner",
          true,
        ),
      /requires arm64, x86_64/,
    );
    assert.throws(
      () => verifyArchitectures("arm64", ["arm64", "x86_64"], "Sparkle"),
      /Sparkle/,
    );
    assert.deepEqual(
      verifyArchitectures("x86_64 arm64\n", ["arm64", "x86_64"], "Pith", true),
      ["x86_64", "arm64"],
    );
    assert.throws(
      () => verifyArchitectures("arm64 x86_64", ["arm64"], "Pith", true),
      /requires arm64/,
    );
    assert.deepEqual(
      verifyArchitectures("arm64 x86_64", ["arm64"], "Sparkle"),
      ["arm64", "x86_64"],
    );
  });
  test("each binary slice supports the macOS version advertised by the bundle", () => {
    assert.deepEqual(
      verifyDeploymentTarget(" minos 14.0\n minos 13.0\n", "14.0", "Pith", 2),
      ["14.0", "13.0"],
    );
    assert.throws(
      () =>
        verifyDeploymentTarget(" minos 15.0\n minos 14.0\n", "14.0", "Pith", 2),
      /must support macOS 14/,
    );
    assert.throws(
      () => verifyDeploymentTarget(" minos 14.1\n", "14.0", "scanner", 1),
      /scanner/,
    );
    assert.throws(
      () => verifyDeploymentTarget(" minos 14.0\n", "14.0", "Pith", 2),
      /all 2 slices/,
    );
    assert.throws(
      () => verifyDeploymentTarget("", "14.0", "Pith", 1),
      /unknown/,
    );
  });
});
