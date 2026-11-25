import assert from "node:assert/strict";
import { test } from "node:test";
import { emitTokensJson } from "../scripts/lib/emit-tokens-json.ts";
import { readTheme } from "../scripts/lib/theme.ts";

test("emitTokensJson holds colours, roles and scales", () => {
  const text = emitTokensJson(readTheme(), "9.9.9");
  assert.ok(text.endsWith("}\n"));
  const tokens = JSON.parse(text);
  assert.deepEqual(Object.keys(tokens), ["version", "colors", "roles", "rings", "radius", "duration", "ease"]);
  assert.equal(tokens.version, "9.9.9");
  assert.equal(Object.keys(tokens.colors).length, 102);
  assert.deepEqual(tokens.colors["lychee-500"], { value: "oklch(0.589 0.173 25.0)", oklch: [0.589, 0.173, 25], hex: "#d04745", p3: [0.75422, 0.31768, 0.29222] });
  assert.equal(Object.keys(tokens.roles).length, 41);
  assert.deepEqual(tokens.roles.textSecondary, { variable: "--role-text-secondary", utility: "fg-secondary", internal: false, dark: "rambutan-400", light: "longan-800", darkHighContrast: "rambutan-300", lightHighContrast: "longan-900" });
  assert.deepEqual(tokens.roles.ring, { variable: "--role-ring", utility: null, internal: true, dark: "rambutan-100", light: "longan-950" });
  assert.deepEqual(tokens.rings, { percents: [5, 10, 15, 20], highContrast: 2.5 });
  assert.equal(tokens.radius.lychee, "0.875rem");
});
