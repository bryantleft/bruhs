// The chat draws its icons with the theme's classes. Iconify stays for one thing, the file type logos in a code
// block's header, which are full-color marks and no part of an icon set for interfaces.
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
function sources(folder = new URL("app/", root)) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const url = new URL(entry.name + (entry.isDirectory() ? "/" : ""), folder);
    if (entry.isDirectory()) return sources(url);
    return /\.(ts|tsx|css)$/.test(entry.name) ? [url] : [];
  });
}

/** The core icons, by the name their class takes. */
const core = Object.keys(JSON.parse(read(new URL("../../packages/ui/src/lib/icons/core.json", root))));

describe("the icon set", () => {
  test("is the theme's: no source file writes a Lucide or Heroicons class, or imports either", () => {
    for (const file of sources()) assert.doesNotMatch(read(file), /lucide|heroicons/i, `${file.pathname} names another icon set`);
  });

  test("is not installed beside it, and Iconify is kept for the file type logos alone", () => {
    const manifest = JSON.parse(read(new URL("package.json", root)));
    const installed = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });
    assert.deepEqual(installed.filter((name) => /lucide|heroicons/.test(name)), []);
    assert.deepEqual(installed.filter((name) => name.includes("iconify")).sort(), ["@iconify-json/vscode-icons", "@iconify/tailwind4"]);
    assert.match(read(new URL("app/root.css", root)), /@plugin "@iconify\/tailwind4" \{\s*prefixes: vscode-icons;\s*\}/);
    for (const file of sources()) {
      for (const [, set] of read(file).matchAll(/\biconify ([a-z0-9-]+)--/g)) assert.equal(set, "vscode-icons", `${file.pathname} draws an Iconify icon from ${set}`);
    }
  });

  test("names core icons only, each written out whole", () => {
    const written = sources().flatMap((file) => [...read(file).matchAll(/(?<![\w/.<-])icon-([a-z0-9]+(?:-[a-z0-9]+)*)(?![\w-])/g)].map((match) => match[1]));
    // The ten the chat shows.
    for (const name of ["arrow-right", "arrow-up", "check", "copy", "gear", "keyboard", "lock-open", "text-aa", "trash", "warning-circle"]) assert.ok(written.includes(name), `no icon-${name} in the app`);
    for (const name of written) assert.ok(core.includes(name), `icon-${name} is not a core icon`);
  });

  test("leaves an icon its own size: none carries the 16px it already has", () => {
    for (const file of sources()) {
      for (const [written] of read(file).matchAll(/"[^"\n]*\bicon-[a-z][^"\n]*"/g)) assert.doesNotMatch(written, /\b(?:h-4 w-4|w-4 h-4|size-4|h-3 w-3)\b/, `${file.pathname}: ${written}`);
    }
  });
});

describe("what the chat draws", () => {
  /** @type {import("vite").ViteDevServer} */
  let vite;
  /** A component of the app, rendered as the chat renders it. */
  const render = async (file, name, props) => renderToStaticMarkup(createElement((await vite.ssrLoadModule(file))[name], props));
  /** The icons in a piece of markup, in the order they come, each as its classes in the order of the alphabet. */
  const icons = (html) => [...html.matchAll(/<span[^>]*class="([^"]*\bicon-[^"]*)"[^>]*><\/span>/g)].map((match) => match[1].split(/\s+/).sort().join(" "));

  before(async () => {
    // Vite loads a component as the app's build does: TypeScript, JSX and the @/ paths. It serves no page.
    vite = await createServer({ configFile: false, root: fileURLToPath(root), resolve: { tsconfigPaths: true }, server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
  });
  after(() => vite?.close());

  test("an answer's two copy buttons draw the copy icon, the message's at 12px", async () => {
    const answer = await render("/app/components/messages/bruh-message.tsx", "default", { content: "Run this:\n\n```bash\npnpm add x\n```" });
    assert.deepEqual(icons(answer).sort(), ["icon-copy text-fg-secondary", "icon-copy size-3 text-rambutan-400"].sort());
    // The file type logo in the code block's header is still Iconify's.
    assert.match(answer, /class="iconify vscode-icons--file-type-shell[^"]*"/);
  });

  test("an error under a message draws the warning circle in the error's color", async () => {
    const error = await render("/app/components/messages/message-error.tsx", "MessageError", { error: "The model did not answer." });
    assert.deepEqual(icons(error), ["icon-warning-circle text-status-critical"]);
  });

  test("a model in a list draws text in, an arrow and text out, each at 12px", async () => {
    const { models } = await vite.ssrLoadModule("/app/lib/data.ts");
    const option = await render("/app/components/model-option.tsx", "ModelOption", { model: models[0] });
    assert.deepEqual(icons(option), ["icon-text-aa size-3 text-rambutan-400", "icon-arrow-right size-3 text-rambutan-500", "icon-text-aa size-3 text-rambutan-400"]);
  });

  test("the input's button draws an arrow to send, and a spinner around a plain dot to stop", async () => {
    const input = (generating) => render("/app/components/chat/input.tsx", "default", { generating, onSend() {}, onStop() {} });
    assert.deepEqual(icons(await input(false)), ["icon-arrow-up text-longan-950"]);
    const stopping = await input(true);
    assert.deepEqual(icons(stopping), []);
    // The dot at the spinner's middle is a shape, not an icon: a round 2px mark in the button's ink.
    const button = stopping.match(/<button[^>]*aria-label="Stop generating"[\s\S]*?<\/button>/)[0];
    assert.match(button, /<span class="spinner size-4"><\/span>/);
    assert.match(button, /<span class="[^"]*\brounded-orb\b[^"]*\bsize-0\.5\b[^"]*"><\/span>|<span class="[^"]*\bsize-0\.5\b[^"]*\brounded-orb\b[^"]*"><\/span>/);
    assert.doesNotMatch(button, /iconify/);
  });

  test("the two panels at the corner draw a keyboard and a gear, and the key field a lock or a bin", async () => {
    assert.deepEqual(icons(await render("/app/components/shortcut-legend.tsx", "default", {})), ["icon-keyboard text-rambutan-200"]);
    const settings = await render("/app/components/settings.tsx", "default", {});
    assert.ok(icons(settings).includes("icon-gear text-rambutan-200"), "no gear on the settings button");
    assert.ok(icons(settings).includes("icon-lock-open size-3"), "no open lock on the button that saves a key");
    // With a key saved the button removes it. A static render reads the store as it began, so the key is put there.
    const { useLLMStore } = await vite.ssrLoadModule("/app/lib/stores.ts");
    const { models } = await vite.ssrLoadModule("/app/lib/data.ts");
    const keys = useLLMStore.getInitialState().keys;
    keys[models[0].provider] = "sk-sample";
    try {
      assert.ok(icons(await render("/app/components/settings.tsx", "default", {})).includes("icon-trash size-3"), "no bin on the button that removes a key");
    } finally {
      delete keys[models[0].provider];
    }
  });
});
