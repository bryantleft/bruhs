import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer, type ViteDevServer } from "vite";

/**
 * The web app draws its banners, its hint, its label, its trail and its bars with the theme's classes: `alert`,
 * `badge`, `breadcrumb` and `meter`. It keeps no recipe of its own for any of them. Pith's disk map is another page
 * and is not touched by this.
 */

const root = new URL("..", import.meta.url);
const read = (file: string): string =>
  readFileSync(new URL(file, root), "utf8");
const GB = 1024 ** 3;
const file = (path: string, gb: number) => ({
  kind: "file",
  name: path.split("/").pop(),
  path,
  size: Math.round(gb * GB),
});
const tree = {
  kind: "dir",
  name: "/",
  path: "/",
  size: 50 * GB,
  files: 3,
  children: [
    file("/Final cut.mov", 31),
    file("/Photos.jpg", 14),
    file("/notes.pdf", 5),
  ],
};
describe("the web app's page, on the theme's classes", () => {
  let vite: ViteDevServer;
  /** The page with its scan in `state`. The hook that runs a scan is stood in for: nothing here scans a disk. */
  async function page(state: object): Promise<string> {
    const stand = await vite.ssrLoadModule("/tests/fixtures/use-scan.ts");
    stand.scanState.current = state;
    const { Route } = await vite.ssrLoadModule("/src/routes/index.tsx");
    return renderToStaticMarkup(createElement(Route.options.component));
  }

  before(async () => {
    vite = await createServer({
      configFile: false,
      root: fileURLToPath(root),
      resolve: {
        tsconfigPaths: true,
        alias: [
          {
            find: "~/hooks/useScan",
            replacement: fileURLToPath(
              new URL("tests/fixtures/use-scan.ts", root),
            ),
          },
        ],
      },
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "custom",
      logLevel: "error",
      optimizeDeps: { noDiscovery: true },
    });
  });
  after(() => vite?.close());

  test("a failed scan is a critical alert across the page, with its icon first", async () => {
    const failed = await page({
      status: "error",
      message: "The scanner could not start.",
    });
    assert.match(
      failed,
      /<div role="alert" class="alert tone-critical shrink-0 rounded-none px-6"><span class="icon-warning"><\/span><p>The scanner could not start\.<\/p><\/div>/,
    );
  });

  // The page of a finished scan draws its map on a canvas that asks for a window, so it can't be rendered here. Its
  // pieces are read from the source, with white space squashed, and looked at in a browser when they change.
  const source = () => read("src/routes/index.tsx").replace(/\s+/g, " ");

  test("folders that were skipped are a warning that is a status, and the access it asks for is in the plain text color", () => {
    const page = source();
    assert.ok(
      page.includes(
        '<div role="status" className="alert tone-warning shrink-0 rounded-none px-6" > <span className="icon-shield-warning" /> <p>',
      ),
      "the warning is not the theme's alert with its icon first",
    );
    assert.ok(
      page.includes(
        '<strong className="text-fg font-medium">Full Disk Access</strong>',
      ),
    );
  });

  test("the hint beside the map is a neutral alert with its icon, and the engine's name is a badge in words", () => {
    const page = source();
    assert.ok(
      page.includes(
        '<div className="alert shrink-0"> <span className="icon-info" /> <p> Click a block to inspect or delete it.',
      ),
      "the hint is not the theme's alert",
    );
    // A badge is 26px tall and the small label beside it 16.5px. With 6px taken off above and below it adds nothing
    // to the row, so the four figures stand on one line. With less, this one stood lower than the other three.
    assert.ok(page.includes('<span className="badge -my-1.5">{badge}</span>'));
    assert.ok(
      page.includes('badge={summary.engine === "bulk" ? "Bulk" : "Standard"}'),
    );
    assert.doesNotMatch(page, /surface-well text-body-sm/);
  });

  test("the trail is the theme's breadcrumb, and where the map stands is plain text that says so", () => {
    const page = source();
    assert.ok(
      page.includes(
        '<nav aria-label="Folder path" className="min-w-0 flex-1 overflow-x-auto" >',
      ),
    );
    assert.ok(
      page.includes(
        '<ol role="list" className="breadcrumb text-code flex-nowrap">',
      ),
    );
    assert.ok(page.includes('<span aria-current="location">{label}</span>'));
    // A folder above it is a button, and the carets are the class's own.
    assert.ok(
      page.includes(
        '<button type="button" onClick={() => breadcrumbTo(i)}> {label} </button>',
      ),
    );
    assert.doesNotMatch(page, /icon-caret-right/);
    // Up is an icon button of the theme's, with its name.
    assert.ok(
      page.includes(
        'aria-label="Go up one level" title="Go up one level" className="btn btn-ghost btn-sm btn-icon"',
      ),
    );
  });

  test("a kind's share is a meter in the kind's own color, with its share in words", async () => {
    const { TypeBreakdown } = await vite.ssrLoadModule(
      "/src/components/type-breakdown.tsx",
    );
    const shares = renderToStaticMarkup(
      createElement(TypeBreakdown, { node: tree }),
    );
    const meters = [...shares.matchAll(/<meter\b[^>]*>[^<]*<\/meter>/g)].map(
      (found) => found[0],
    );
    assert.equal(meters.length, 3);
    assert.match(
      meters[0],
      /^<meter class="meter mt-1\.5" min="0" max="100" value="62" aria-label="Video, 62% of this folder" style="--tone-ink:var\(--color-[a-z]+-\d+\)">62%<\/meter>$/,
    );
    assert.doesNotMatch(shares, /rounded-orb/);
  });

  test("the dialog says a move failed in a critical alert", () => {
    assert.match(
      read("src/components/delete-dialog.tsx").replace(/\s+/g, " "),
      /<p role="alert" className="alert tone-critical mt-4"> \{error\} <\/p>/,
    );
  });

  test("no red, yellow or blue shade is written by hand in the web app's own files", () => {
    for (const name of [
      "src/routes/index.tsx",
      "src/components/delete-dialog.tsx",
      "src/components/type-breakdown.tsx",
    ]) {
      assert.doesNotMatch(
        read(name),
        /\b(?:lychee|durian|blueberry)-\d/,
        `${name} names a shade`,
      );
    }
    assert.doesNotMatch(read("src/routes/index.tsx"), /function Banner/);
  });
});
