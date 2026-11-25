import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { emitRolesCss } from "../scripts/lib/emit-roles-css.ts";

const css = emitRolesCss();
const at = (needle: string) => { const i = css.indexOf(needle); assert.ok(i >= 0, `missing: ${needle}`); return i; };

describe("emitRolesCss", () => {
  test("declares dark on the root, with the ring strengths", () => {
    at(':root, [data-theme="dark"] {');
    at("color-scheme: dark;");
    at("--ring-5: 5%;");
    at("--ring-20: 20%;");
    at("--role-canvas: var(--color-longan-950);");
    at("--role-surface-floating: color-mix(in oklab, var(--color-longan-800) 90%, var(--color-longan-700));");
    at("--role-hairline: color-mix(in oklab, var(--color-rambutan-100) 10%, transparent);");
  });
  test("declares light after dark, so a light root wins", () => {
    assert.ok(at('[data-theme="light"] {') > at(':root, [data-theme="dark"] {'));
    at("--role-canvas: var(--color-longan-50);");
  });
  test("follows the system", () => {
    at('[data-theme="system"] { color-scheme: light dark; }');
    at("@media (prefers-color-scheme: light) {");
  });
  test("puts increased contrast after both, with stronger rings", () => {
    const more = at("@media (prefers-contrast: more) {");
    assert.ok(more > at('[data-theme="light"] {'));
    at("--ring-10: 25%;");
    at("--role-text-secondary: var(--color-rambutan-300);");
    at("--role-fill-hover: color-mix(in oklab, var(--color-rambutan-100) 20%, transparent);");
  });
  test("lets a dark island inside a light, increased-contrast page get the dark values", () => {
    at(':root[data-contrast="more"], [data-theme="dark"][data-contrast="more"], :root[data-contrast="more"] [data-theme="dark"] {');
    assert.ok(at('[data-theme="light"][data-contrast="more"], :root[data-contrast="more"] [data-theme="light"] {') > at(':root[data-contrast="more"] [data-theme="dark"] {'));
  });
  test("gives a follow-the-system island its own increased contrast, dark until the system is light", () => {
    const island = at('[data-theme="system"][data-contrast="more"] {');
    assert.ok(island > at(':root[data-contrast="more"] [data-theme="dark"] {'));
    assert.ok(at('[data-theme="system"][data-contrast="more"], :root[data-contrast="more"] [data-theme="system"] {') > island);
  });
  test("re-declares in light a role only the dark increased-contrast variant touches", () => {
    // Under the system setting the root's dark block also matches a light root, so light must restate the role.
    const out = emitRolesCss({ canvas: { dark: "longan-950", light: "longan-50" }, mark: { dark: "longan-600", light: "longan-700", darkHighContrast: "longan-500" } });
    const block = (selector: string) => { const from = out.indexOf(selector); assert.ok(from >= 0, `missing: ${selector}`); return out.slice(from, out.indexOf("}", from)); };
    assert.ok(block('[data-theme="light"][data-contrast="more"]').includes("--role-mark: var(--color-longan-700);"));
    assert.ok(block(':root[data-contrast="more"], [data-theme="dark"][data-contrast="more"]').includes("--role-mark: var(--color-longan-500);"));
    assert.equal(block('[data-theme="light"][data-contrast="more"]').includes("--role-canvas"), false);
  });
  test("maps utilities to role variables, public roles only", () => {
    at("@theme inline {");
    at("--color-fg-secondary: var(--role-text-secondary);");
    at("--color-surface-card: var(--role-surface-card);");
    assert.equal(css.includes("--color-ring:"), false);
    assert.equal(css.includes("--color-control-raised:"), false);
    assert.equal(css.match(/--color-[\w-]+: var\(--role-/g)?.length, 29);
  });
  test("uses no light-dark() and no calc()", () => {
    assert.equal(/light-dark\(|calc\(/.test(css), false);
  });
});
