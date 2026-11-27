// The brand files `bruhs-theme-brand` writes, where the app uses them. Plain JavaScript.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("the head links the 32px ICO first, then the SVG, the app icon and the manifest", () => {
  const root = read("../app/root.tsx");
  const order = ["/favicon.ico", "/favicon.svg", "/apple-touch-icon.png", "/manifest.webmanifest"].map((href) => root.indexOf(`href="${href}"`));
  assert.ok(order.every((at) => at >= 0), `missing: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(root, /<link rel="icon" href="\/favicon\.ico" sizes="32x32" \/>/);
});

test("an answer's 20px Bruh is the small cut, whose face shows at that size", () => {
  assert.match(read("../app/components/messages/bruh-message.tsx"), /src="\/bruhs\/right-small\.svg"/);
});
