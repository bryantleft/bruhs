// The chat's toasts and its palette are the theme's: a native dialog with the palette's classes that the theme's
// script opens, filters and moves through, and `toast()` in place of a toast library. Rendered as the chat renders
// them, and read from the source where a call can't be rendered.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const root = new URL("..", import.meta.url);
const read = (file) => readFileSync(new URL(file, root), "utf8");
function sources(folder = new URL("app/", root)) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const url = new URL(entry.name + (entry.isDirectory() ? "/" : ""), folder);
    if (entry.isDirectory()) return sources(url);
    return /\.(ts|tsx|css)$/.test(entry.name) ? [url] : [];
  });
}

describe("the model palette", () => {
  /** @type {import("vite").ViteDevServer} */
  let vite;
  const render = async (file, name, props) => renderToStaticMarkup(createElement((await vite.ssrLoadModule(file))[name], props));
  before(async () => {
    vite = await createServer({ configFile: false, root: fileURLToPath(root), resolve: { tsconfigPaths: true }, server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
  });
  after(() => vite?.close());

  test("is a native dialog with the palette's parts, which the theme's script opens on Command K and filters", async () => {
    const palette = await render("/app/components/command-bar.tsx", "default", {});
    // React sets the rows' pictures to load first, ahead of the dialog itself.
    const open = palette.match(/<dialog\b[^>]*>/)?.[0] ?? "";
    assert.match(open, /\sclass="dialog palette"/);
    assert.match(open, /\sdata-hotkey="k"/);
    assert.match(open, /\sdata-filter(?:=""|[\s>])/);
    assert.match(open, /\saria-label="Switch model"/);
    // Closed until the script or a person opens it: React never writes that it is open.
    assert.doesNotMatch(open, /\sopen(?:=|[\s>])/);
    for (const part of ['<div class="palette-field">', 'role="combobox"', 'aria-controls="models"', '<div class="palette-list" id="models" role="listbox"', '<p class="palette-heading" role="presentation">Models</p>', '<p class="palette-status" role="status"></p>', '<div class="palette-keys" aria-hidden="true">', '<form method="dialog">']) {
      assert.ok(palette.includes(part), `the palette lacks ${part}`);
    }
    assert.doesNotMatch(palette, /cmdk/);
  });

  test("has a row for every model, which Tab passes by, and the current one can't be used and says so in words", async () => {
    const { models } = await vite.ssrLoadModule("/app/lib/data.ts");
    const palette = await render("/app/components/command-bar.tsx", "default", {});
    const rows = [...palette.matchAll(/<button type="button" class="menu-item" role="option"[^>]*>[\s\S]*?<\/button>/g)].map((found) => found[0]);
    assert.equal(rows.length, models.length);
    for (const row of rows) {
      assert.match(row, /\sid="model-[^"]+"/);
      assert.match(row, /\stabindex="-1"/);
      assert.match(row, /\saria-selected="false"/);
    }
    const current = rows.filter((row) => /\saria-disabled="true"/.test(row));
    assert.equal(current.length, 1);
    assert.match(current[0], />Current<\/span><\/button>$/);
    assert.equal(rows.filter((row) => row.includes(">Current<")).length, 1);
    // Every model's name is in its row's words, which is what the script filters by.
    for (const model of models) assert.ok(rows.some((row) => row.includes(model.name)), model.name);
  });

  test("the settings' box and its field are the theme's classes", async () => {
    const settings = await render("/app/components/settings.tsx", "default", {});
    assert.match(settings, /<label class="choice [^"]*"><input[^>]*\stype="checkbox"[^>]*\sclass="checkbox"[^>]*\/?><span[^>]*>Remember keys on this device<\/span><\/label>/);
    assert.match(settings, /<div class="field">/);
    assert.doesNotMatch(settings, /accent-persimmon/);
    // The panel keeps its own small, quiet type on the classes: its three labels are set alike, as they were.
    const small = "text-label-sm text-fg-secondary";
    assert.match(settings, new RegExp(`<legend class="${small} mb-2">Model</legend>`));
    assert.match(settings, new RegExp(`<label for="[^"]*" class="${small}">API key \\(`));
    assert.match(settings, new RegExp(`<label class="choice ${small}">`));
  });
});

describe("the libraries the theme stands in for", () => {
  test("sonner and cmdk are gone from the app, and so is everything they brought", () => {
    const manifest = JSON.parse(read("package.json"));
    const installed = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });
    assert.deepEqual(installed.filter((name) => /^(?:sonner|cmdk)$|^@radix-ui\//.test(name)), []);
    for (const file of sources()) assert.doesNotMatch(readFileSync(file, "utf8"), /from "(?:sonner|cmdk)"|@radix-ui/, `${file.pathname} still imports one`);
    // The lockfile's record of what this app asks for.
    const lock = read("../../pnpm-lock.yaml");
    const importer = lock.slice(lock.indexOf("\n  apps/ai:\n"), lock.indexOf("\n  apps/", lock.indexOf("\n  apps/ai:\n") + 5));
    assert.ok(importer.length > 100, "the lockfile has no record of this app");
    assert.doesNotMatch(importer, /\n\s+(?:sonner|cmdk):/);
  });

  test("the page loads the theme's script once and mounts no toaster of a library's", () => {
    const page = read("app/root.tsx");
    assert.equal((page.match(/import "@bruhs\/theme\/script";/g) ?? []).length, 1);
    assert.doesNotMatch(page, /Toaster/);
  });

  test("a toast is the theme's: words, an icon by its class, and an action that puts the message back", () => {
    const source = read("app/components/chat/messages.tsx").replace(/\s+/g, " ");
    assert.match(source, /import \{ toast \} from "@bruhs\/theme\/script";/);
    assert.ok(source.includes('toast("Message copied", { tone: "tone-normal", icon: "icon-check" })'), "the copy toast is not the theme's");
    assert.match(source, /toast\("Message deleted", \{ icon: "icon-trash", action: \{ label: "Undo", run: \(\) => setMessages\(previous\) \},? \}\)/);
    assert.doesNotMatch(source, /toast\.custom|toast\.dismiss/);
  });
});

describe("colors and motion", () => {
  test("an error takes the role's color: no lychee shade is left in the app", () => {
    for (const file of sources()) assert.doesNotMatch(readFileSync(file, "utf8"), /\blychee-\d/, `${file.pathname} names a lychee shade`);
  });

  test("motion of a place or a size waits for someone who has not asked for less", () => {
    // A fade is no motion. A width, a height, a place or a turn is.
    const moving = /(?<![\w:-])((?:[a-z-]+:)*)(transition-\[[^\]]*(?:width|height|top|left|margin|padding|ry)[^\]]*\]|transition-transform|scale-\d+)/g;
    let seen = 0;
    for (const file of sources()) {
      for (const [, variants, name] of readFileSync(file, "utf8").matchAll(moving)) {
        seen += 1;
        assert.ok(variants.split(":").includes("motion-safe"), `${file.pathname}: ${variants}${name} moves for everyone`);
      }
    }
    assert.ok(seen >= 10, `only ${seen} moving transitions found, so this holds little`);
  });

  test("the first screen enters by the theme's own fade, and is there with no script", async () => {
    const home = read("app/routes/home.tsx");
    assert.match(home, /animate-fade-in/);
    assert.doesNotMatch(home, /opacity-0/);
  });
});
