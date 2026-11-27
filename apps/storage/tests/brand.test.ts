// The web app's head links the brand files `bruhs-theme-brand` writes, in the theme guide's order. Plain JavaScript.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const root = readFileSync(
  new URL("../src/routes/__root.tsx", import.meta.url),
  "utf8",
);

test("the head links the 32px ICO first, then the SVG, the app icon and the manifest", () => {
  const order = [
    "/favicon.ico",
    "/favicon.svg",
    "/apple-touch-icon.png",
    "/manifest.webmanifest",
  ].map((href) => root.indexOf(`href: "${href}"`));
  assert.ok(
    order.every((at) => at >= 0),
    `missing: ${order}`,
  );
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    order,
  );
  assert.match(
    root,
    /\{ rel: "icon", href: "\/favicon\.ico", sizes: "32x32" \}/,
  );
});
