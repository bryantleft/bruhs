// The domain search draws its one icon, the warning on a name it couldn't check, with the theme's class.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const root = new URL("..", import.meta.url);
const read = (file) => readFileSync(file, "utf8");

/** Every source file of the app that can hold markup or a class. */
function sources(folder = new URL("src/", root)) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const url = new URL(entry.name + (entry.isDirectory() ? "/" : ""), folder);
    if (entry.isDirectory()) return sources(url);
    return /\.(ts|tsx|css)$/.test(entry.name) ? [url] : [];
  });
}

describe("the icon set", () => {
  test("is the theme's: no source file imports Lucide or Heroicons, or names either", () => {
    for (const file of sources()) {
      assert.doesNotMatch(
        read(file),
        /lucide|heroicons/i,
        `${file.pathname} names another icon set`,
      );
    }
  });

  test("is not installed beside it", () => {
    const manifest = JSON.parse(read(new URL("package.json", root)));
    const installed = Object.keys({
      ...manifest.dependencies,
      ...manifest.devDependencies,
    });
    assert.deepEqual(
      installed.filter((name) => /lucide|heroicons|iconify/.test(name)),
      [],
    );
  });
});

describe("a name's card", () => {
  /** @type {import("vite").ViteDevServer} */
  let vite;
  /** A card for a name whose check is in `check`, rendered as the results render it. */
  async function card(check) {
    const { DomainCard } = await vite.ssrLoadModule(
      "/src/components/domain-card.tsx",
    );
    return renderToStaticMarkup(
      createElement(DomainCard, {
        domain: { name: "sample", tld: ".dev", fullDomain: "sample.dev", check },
      }),
    );
  }
  /** The icons in a piece of markup, each as its classes in the order of the alphabet. */
  const icons = (html) =>
    [...html.matchAll(/<span[^>]*class="([^"]*\bicon-[^"]*)"[^>]*><\/span>/g)].map(
      (match) => match[1].split(/\s+/).sort().join(" "),
    );

  before(async () => {
    // Vite loads the component as the app's build does: TypeScript, JSX and the ~/ paths. It serves no page.
    vite = await createServer({
      configFile: false,
      root: fileURLToPath(root),
      resolve: { tsconfigPaths: true },
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "custom",
      logLevel: "error",
      optimizeDeps: { noDiscovery: true },
    });
  });
  after(() => vite?.close());

  test("draws the warning beside the words when a name couldn't be checked, in the error's color", async () => {
    const failed = await card({ status: "error", message: "No answer." });
    assert.match(failed, /Couldn(?:'|&#x27;)t check/);
    assert.deepEqual(icons(failed), ["icon-warning size-3.5 text-lychee-400"]);
    // No inline SVG is left, which is what a Lucide component renders.
    assert.doesNotMatch(failed, /<svg/);
  });

  test("draws no icon for a name that was checked, or is being checked", async () => {
    for (const check of [
      { status: "checking" },
      { status: "done", availability: "available" },
      { status: "done", availability: "unavailable" },
    ]) {
      assert.deepEqual(icons(await card(check)), [], JSON.stringify(check));
    }
  });
});
