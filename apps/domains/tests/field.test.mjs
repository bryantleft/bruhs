// The search field is the theme's `field`: its label, its control, and one line under it that is a hint or an error.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const root = new URL("..", import.meta.url);

describe("the search field", () => {
  /** @type {import("vite").ViteDevServer} */
  let vite;
  /** The field as the page renders it, for what the query parsed to. */
  async function field(parsed) {
    const { SearchInput } = await vite.ssrLoadModule(
      "/src/components/search-input.tsx",
    );
    return renderToStaticMarkup(
      createElement(SearchInput, { value: "", onChange() {}, parsed }),
    );
  }
  /** An element's attributes, by the tag it opens with. */
  const tag = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`))?.[0] ?? "";
  const classes = (opening) => (opening.match(/\sclass="([^"]*)"/)?.[1] ?? "").split(/\s+/);

  before(async () => {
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

  test("is a field, with a label only a screen reader meets and a control at its own size", async () => {
    const html = await field({ kind: "empty" });
    assert.ok(classes(tag(html, "div")).includes("field"));
    // A label with a class keeps its own type, so the theme leaves this one hidden.
    assert.deepEqual(classes(tag(html, "label")), ["sr-only"]);
    for (const name of ["input", "text-body-lg", "h-14", "px-6"]) {
      assert.ok(classes(tag(html, "input")).includes(name), name);
    }
  });

  test("puts a hint under the control, said to a screen reader when it changes", async () => {
    for (const parsed of [{ kind: "empty" }, { kind: "incomplete" }]) {
      const html = await field(parsed);
      const line = tag(html, "p");
      assert.ok(classes(line).includes("field-help"), parsed.kind);
      assert.equal(classes(line).includes("field-error"), false, parsed.kind);
      assert.match(line, /\saria-live="polite"/);
      assert.match(tag(html, "input"), /\saria-invalid="false"/);
      // The control is described by that line.
      assert.equal(
        tag(html, "input").match(/\saria-describedby="([^"]*)"/)?.[1],
        line.match(/\sid="([^"]*)"/)?.[1],
      );
    }
  });

  test("puts the error there when what was typed can't be looked up, in the theme's critical color", async () => {
    for (const parsed of [
      { kind: "too-short" },
      { kind: "invalid-label", label: "-a" },
      { kind: "invalid-tld", tld: ".nope" },
    ]) {
      const html = await field(parsed);
      const line = tag(html, "p");
      assert.ok(classes(line).includes("field-error"), parsed.kind);
      assert.equal(classes(line).includes("field-help"), false, parsed.kind);
      assert.match(line, /\saria-live="polite"/);
      assert.match(tag(html, "input"), /\saria-invalid="true"/);
    }
  });

  test("names no color of its own", async () => {
    for (const parsed of [{ kind: "empty" }, { kind: "too-short" }]) {
      assert.doesNotMatch(
        await field(parsed),
        /(?:lychee|rambutan|longan)-\d{2,3}/,
        parsed.kind,
      );
    }
  });
});
