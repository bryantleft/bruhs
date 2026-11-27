import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import * as theme from "@bruhs/theme/icons";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer, type ViteDevServer } from "vite";
import type { Category } from "../src/lib/format.ts";
import { KIND_GLYPHS } from "../src/lib/kind-glyphs.ts";

/**
 * The storage app and Pith's page draw every icon from the theme: a class in markup, and the theme's own drawings on
 * the disk map's canvas and in the two SVGs the page builds from them. No other icon set comes with them.
 */

const root = new URL("..", import.meta.url);

/** Every source file of the app and of Pith's page that can hold markup, a class or a drawing. */
function sources(folder: URL): URL[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const url = new URL(entry.name + (entry.isDirectory() ? "/" : ""), folder);
    if (entry.isDirectory()) return sources(url);
    return /\.(ts|tsx|css)$/.test(entry.name) ? [url] : [];
  });
}
const files = [
  ...sources(new URL("src/", root)),
  ...sources(new URL("native-web/", root)),
];
const read = (file: URL) => readFileSync(file, "utf8");

/** An icon's name as the theme's module exports it: `film-strip` is `filmStrip`. */
const exported = (name: string) =>
  name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
const drawingOf = (name: string, fill = false) =>
  theme.icon((theme as unknown as Record<string, theme.Icon>)[exported(name)], {
    fill,
  });

describe("the icon set", () => {
  test("is the theme's alone: no source file imports or names Lucide or Heroicons", () => {
    for (const file of files) {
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

  test("names core icons only, each written out whole", () => {
    const written = files.flatMap((file) =>
      [
        ...read(file).matchAll(
          /(?<![\w/.<-])icon-([a-z0-9]+(?:-[a-z0-9]+)*)(?![\w-])/g,
        ),
      ].map((match) => match[1]),
    );
    // The eight the web app shows: its header, its alerts, the way up above the map, the hint and the two buttons.
    // The carets between the folders of the trail are the breadcrumb class's own, so none is written.
    for (const name of [
      "arrow-elbow-left-up",
      "hard-drive",
      "info",
      "magnifying-glass",
      "shield-warning",
      "trash",
      "warning",
      "x",
    ]) {
      assert.ok(written.includes(name), `no icon-${name} in the app`);
    }
    for (const name of written) {
      assert.ok(
        theme.CORE_ICONS.includes(name.replace(/-fill$/, "")),
        `icon-${name} is not a core icon`,
      );
    }
  });
});

describe("each kind's glyph", () => {
  /** The core icon each kind of file shows, as the design's list gives it to the disk map. */
  const KIND_ICON: Record<Category, string> = {
    code: "code",
    image: "image",
    video: "film-strip",
    audio: "music-notes",
    document: "file-text",
    archive: "archive",
    binary: "binary",
    other: "question",
  };

  test("is the theme's drawing of its core icon, as its class draws it at 16", () => {
    // Not the fill cut, which is Phosphor's: there code, image, film strip and binary are four filled rectangles
    // with small cut-outs, and at the map's 14 px they read as one. The glyph is the cue for someone who can't go
    // by color.
    assert.deepEqual(
      Object.keys(KIND_GLYPHS).sort(),
      Object.keys(KIND_ICON).sort(),
    );
    for (const [kind, name] of Object.entries(KIND_ICON)) {
      assert.ok(theme.CORE_ICONS.includes(name), `${name} is not a core icon`);
      assert.deepEqual(
        KIND_GLYPHS[kind as Category],
        drawingOf(name),
        `${kind} doesn't draw icon-${name}`,
      );
    }
  });

  test("is drawn on the theme's grid, whatever its width, by the map and by the list of kinds", () => {
    // Bruhs' own drawing at 16 comes on 16 units, where Phosphor's came on 256. Nothing here may assume either.
    assert.equal(KIND_GLYPHS.video.box, 16);
    const marks = read(new URL("src/components/map-marks.ts", root));
    const legend = read(new URL("native-web/kind-legend.tsx", root));
    for (const source of [marks, legend]) {
      assert.doesNotMatch(source, /GLYPH_BOX|\b256\b/);
      assert.match(source, /KIND_GLYPHS\[/);
    }
    assert.doesNotMatch(
      read(new URL("src/lib/kind-glyphs.ts", root)),
      /\bd: "M|GLYPH_BOX/,
      "kind-glyphs.ts still holds path data of its own",
    );
  });
});

describe("the padlock", () => {
  test("is the theme's lock, in the fill cut, on the map and in the hover card", async () => {
    const { PADLOCK_GLYPH } = await import("../src/components/map-marks.ts");
    assert.deepEqual(PADLOCK_GLYPH, drawingOf("lock", true));
    const canvas = read(new URL("src/components/treemap-canvas.tsx", root));
    assert.match(canvas, /PADLOCK_GLYPH/);
    assert.doesNotMatch(canvas, /PADLOCK_PATH|PADLOCK_BOX/);
  });
});

describe("the web app's stylesheet", () => {
  test("leaves the tests unread, where a file's name reads as an icon", () => {
    // Tailwind reads every file in the app for class names. tests/icon-control.swift names a control, and
    // "icon-control" is Phosphor's Control key, so the app's CSS carried a drawing no page shows.
    assert.match(
      read(new URL("src/styles.css", root)),
      /^@source not "\.\.\/tests";$/m,
    );
  });
});

/**
 * Pith's page shows no icon by class: its glyphs and its padlock are drawings, and its other icons are macOS's own.
 * Tailwind writes a rule for every class it reads, so the page's stylesheet must not read a component of the web app
 * that names an icon, or Pith would ship a drawing it never shows.
 */
describe("Pith's stylesheet", () => {
  const styles = read(new URL("native-web/styles.css", root));
  const folder = new URL("native-web/", root);
  const listed = (pattern: RegExp) =>
    [...styles.matchAll(pattern)].map((match) => new URL(match[1], folder));

  test("reads none of the web app's components that draw an icon by class", () => {
    const left = listed(/@source not "([^"]+)";/g).map((url) => url.href);
    const taken = listed(/@source "([^"]+)";/g).flatMap((url) =>
      url.pathname.endsWith("/") || !/\.\w+$/.test(url.pathname)
        ? sources(new URL(`${url.href.replace(/\/$/, "")}/`))
        : [url],
    );
    assert.ok(taken.length > 10, "the stylesheet's sources weren't found");
    for (const file of taken) {
      if (left.includes(file.href)) continue;
      assert.doesNotMatch(
        read(file),
        /(?<![\w/.<-])icon-[a-z0-9]+(?:-[a-z0-9]+)*(?![\w-])/,
        `Pith's stylesheet reads ${file.pathname}, which names an icon`,
      );
    }
    // And each file it leaves out is one the page itself never loads.
    const page = sources(folder)
      .map((file) => read(file))
      .join("\n");
    for (const href of left) {
      const name =
        href
          .split("/")
          .pop()
          ?.replace(/\.tsx?$/, "") ?? "";
      assert.ok(name.length > 0);
      assert.ok(
        !page.includes(`components/${name}"`),
        `Pith's page loads ${name}, which its stylesheet leaves out`,
      );
    }
  });
});

describe("the web app's controls", () => {
  let vite: ViteDevServer;
  const render = async (file: string, name: string, props: object) =>
    renderToStaticMarkup(
      createElement((await vite.ssrLoadModule(file))[name], props),
    );
  /** The icons in a piece of markup, each as the class it is written with. */
  const icons = (html: string) =>
    [...html.matchAll(/<span[^>]*class="([^"]*\bicon-[^"]*)"[^>]*><\/span>/g)]
      .map((match) => match[1])
      .sort();

  before(async () => {
    // Vite loads a component as the app's build does: TypeScript, JSX and the ~/ paths. It serves no page.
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

  const controls = (scanning: boolean) =>
    render("/src/components/scan-controls.tsx", "ScanControls", {
      scanning,
      progress: null,
      onScan() {},
      onCancel() {},
    });

  test("draw the scan button's glass and the cancel button's cross by class, at the class's own size", async () => {
    assert.deepEqual(icons(await controls(false)), ["icon-magnifying-glass"]);
    assert.deepEqual(icons(await controls(true)), ["icon-x"]);
    // No inline SVG is left, which is what a Lucide component renders.
    assert.doesNotMatch(await controls(false), /<svg/);
  });

  test("draw the warning and the bin in the dialog that asks before it moves anything", async () => {
    const dialog = await render(
      "/src/components/delete-dialog.tsx",
      "DeleteDialog",
      {
        target: { kind: "file", name: "a.mov", path: "/r/a.mov", size: 1 },
        onClose() {},
        onTrashed() {},
      },
    );
    assert.deepEqual(icons(dialog), ["icon-trash", "icon-warning"]);
    assert.doesNotMatch(dialog, /<svg/);
  });

  test("draw the drive in the page's header and, larger and in the regular cut, where no scan has run", async () => {
    const { Route } = await vite.ssrLoadModule("/src/routes/index.tsx");
    const page = renderToStaticMarkup(createElement(Route.options.component));
    assert.deepEqual(icons(page), [
      "icon-hard-drive",
      "icon-hard-drive",
      "icon-hard-drive/24",
      "icon-magnifying-glass",
    ]);
    assert.doesNotMatch(page, /<svg/);
  });
});

describe("a banner on the web app's page", () => {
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

  test("draws its icon in its tone's ink: a failed scan's warning in red", async () => {
    const failed = await page({
      status: "error",
      message: "The scanner could not start.",
    });
    assert.match(failed, /The scanner could not start\./);
    // It is the theme's alert, which gives its icon the tone's ink. An icon is no SVG, so a rule that reaches for
    // one colours nothing.
    assert.match(
      failed,
      /<div role="alert" class="alert tone-critical[^"]*"><span class="icon-warning"><\/span><p>/,
    );
    assert.doesNotMatch(failed, /_svg\]/);
  });
});
