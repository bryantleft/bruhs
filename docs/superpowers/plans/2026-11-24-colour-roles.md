# Colour roles and light mode: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One stylesheet renders `@bruhs/theme` in dark, light and increased contrast, with every component class on roles and one generator writing every form of the tokens.

**Architecture:** `packages/ui/src/lib/semantic.ts` stays the one definition of roles. Build-time modules in `packages/ui/scripts/lib/` read the theme and write four targets: role CSS, Swift, a token file and Outside's hex palette. `components.css` and the document defaults stop naming palette colours and use `--role-*` variables instead.

**Tech stack:** Node 26 (runs `.ts` directly, tests with `node --test`), Tailwind CSS 4.3, Astro 7, Swift 6.3. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-24-colour-roles-design.md`. Its prototype pages and pictures are in `docs/superpowers/specs/2026-11-24-bruhs-complete-system/` (`roles-*.html`, `roles-dark-*.png`, `roles-prototype.mjs`).

## Global constraints

- Core styling must work on Safari 16.4, Chrome 111 and Firefox 128. Do not use `light-dark()`, and do not use `calc()` inside `color-mix()`.
- Dark is the default and needs no attribute. Light is opt-in. Increased contrast follows `prefers-contrast: more` in every app.
- Role variables are named `--role-<kebab-case role>`. `--surface-ring` stays a percentage.
- Neither `components.css` nor the `@layer base` blocks of `index.css` may name a palette colour or `white` when this is done.
- Contrast floors: 4.5 for text, 3 for marks and scroll thumbs. 96 checks per appearance, 384 in all.
- `apps/outside/src/theme/palette.ts` must come out byte for byte unchanged.
- UI copy follows `packages/ui/AGENTS.md` section 17: sentence case, no bullets or dashes in interface text.
- Every app's `check` stays green at each commit. `bruhs-theme-lint` must pass wherever it runs.
- Commit to `main` by explicit path with a Conventional Commit and the trailer `Assisted-by: Claude:claude-fable-5-2`. Never `git add -A`. Do not push.
- These uncommitted files are someone else's work in progress. Never stage or edit them: `apps/storage/native/README.md`, `apps/storage/scanner/src/cleanup.rs`, `apps/storage/scanner/src/cleanup/`, `apps/storage/scanner/tests/mcp_tests.rs`, `apps/storage/tests/mcp-client.integration.ts`.
- Before any step that opens windows on this Mac, check the frontmost app. If a game is in front, skip the step and report it.

## Review focus

1. **An app defines its own `--color-*` with a role's utility name.** Component classes must not change. Pinned in Task 7 (components read only `--role-*`) and Task 6 (`@theme inline`).
2. **A dark island inside a light page with increased contrast.** The island must get the dark increased-contrast values. Pinned in Task 6 (selector list and block order).
3. **An app overrides `--surface-ring` with a plain percentage**, as `apps/ai` does. The ring must still draw. Pinned in Task 7.
4. **An engine where `::backdrop` doesn't inherit variables** (Safari before 17.4). The dialog backdrop must still dim the page. Pinned in Task 7 (literal fallback).
5. **A role names a token that doesn't exist.** Every target must stop with the role's name instead of writing a broken value. Pinned in Task 4 (`assertRolesExist`), which both commands call before writing.

---

### Task 0: Workspace and the dark baseline

No commit. Everything here lives outside the repo, in a scratch directory called `$SCRATCH` below.

- [ ] **Step 1: Make `pnpm` runnable**

Run `pnpm --version`. If it prints `12.16.1`, skip this step. In the shell this plan was written in, Homebrew's pnpm 10 fails to switch to the pinned 12.16.1 with `ENOEXEC`. If so, write `$SCRATCH/bin/pnpm` (mode 755) and put `$SCRATCH/bin` first on `PATH` in every later command:

```sh
#!/bin/sh
exec node "$HOME/Library/pnpm/.tools/pnpm/12.16.1/node_modules/pnpm/bin/pnpm.mjs" "$@"
```

- [ ] **Step 2: Install**

Run: `pnpm install --frozen-lockfile` at the repo root.
Expected: it completes and `node_modules/.bin/turbo` exists.

- [ ] **Step 3: Record the starting state of the checks**

Run: `pnpm check:theme`, then `pnpm --filter storage test`.
Expected: `verify-tokens: 102 colours fit Display P3; 21 semantic roles resolve and meet their contrast`, and the storage tests pass. Write down anything that fails before any change, so it isn't blamed on this work.

- [ ] **Step 4: Screenshot every site page in dark**

Run `pnpm --filter design build`. Serve the static output it prints (`apps/design/.vercel/output/static`, or `dist`) with `python3 -m http.server <port>`. For each of the 18 routes (`/`, `/colors`, `/typography`, `/radius`, `/elevation`, `/surfaces`, `/spacing`, `/motion`, `/buttons`, `/badges`, `/forms`, `/overlays`, `/feedback`, `/code`, `/icons`, `/bruhs`, `/dither`, `/agents`) run:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1280,6000 --virtual-time-budget=4000 \
  --screenshot="$SCRATCH/shots/before/<name>.png" "http://localhost:<port><route>"
```

Expected: 18 PNGs in `$SCRATCH/shots/before/`. Stop the server.

---

### Task 1: Colour maths

**Files:**
- Modify: `packages/ui/src/lib/oklch.ts`
- Modify: `packages/ui/package.json` (scripts)
- Test: `packages/ui/tests/oklch.test.ts`

**Interfaces:**
- Consumes: `Oklch`, `toLinear`, `toRgb`, `fitChroma`, `contrast`, `parseColorTokens` from `oklch.ts`, all unchanged.
- Produces, exported from `oklch.ts`:
  - `mix(a: Oklch, b: Oklch, weight: number): Oklch`: OKLab interpolation; weight 0 gives `a`, 1 gives `b`.
  - `fromRgb(rgb: readonly [number, number, number]): Oklch`: gamma-encoded sRGB, components 0 to 1.
  - `over(top: Oklch, alpha: number, under: Oklch): Oklch`: `top` at `alpha` painted over opaque `under`, source-over in gamma-encoded sRGB with both clipped to sRGB first.
  - `toHex(color: Oklch): string`: `#rrggbb` after `fitChroma(color, "srgb")`.
  - `toClippedHex(color: Oklch): string`: `#rrggbb` with each channel clipped to 0…1 and rounded half to even, no chroma fitting. This is the conversion Outside's palette was generated with.

- [ ] **Step 1: Write the failing tests**

```ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { contrast, fromRgb, mix, over, parseColorTokens, toClippedHex, toHex, toRgb } from "../src/lib/oklch.ts";

const tokens = parseColorTokens(readFileSync(new URL("../src/styles/index.css", import.meta.url), "utf8"));
const t = (name: string) => tokens.get(name)!;
const close = (actual: number, expected: number, within: number) => assert.ok(Math.abs(actual - expected) <= within, `${actual} is not within ${within} of ${expected}`);

describe("mix", () => {
  test("returns either end at weight 0 and 1", () => {
    close(mix(t("longan-800"), t("longan-700"), 0).l, 0.265, 1e-9);
    close(mix(t("longan-800"), t("longan-700"), 1).l, 0.477, 1e-9);
  });
  test("interpolates in OKLab", () => {
    const floating = mix(t("longan-800"), t("longan-700"), 0.1);
    close(floating.l, 0.2862, 1e-4);
    close(floating.c, 0.0125, 1e-4);
    assert.equal(toHex(floating), "#2f2924");
  });
});

describe("fromRgb", () => {
  test("inverts toRgb for an sRGB colour", () => {
    const back = fromRgb(toRgb(t("pandan-500"), "srgb"));
    close(back.l, 0.665, 1e-4);
    close(back.c, 0.139, 1e-4);
    close(back.h, 130.24, 0.01);
  });
});

describe("over", () => {
  test("paints an alpha colour as a browser does", () => {
    assert.equal(toHex(over(t("rambutan-100"), 0.1, t("longan-950"))), "#2b2723");
  });
  test("gives the contrast of text on a tinted surface", () => {
    const floating = mix(t("longan-800"), t("longan-700"), 0.1);
    assert.equal(contrast(t("rambutan-500"), over(t("rambutan-100"), 0.05, floating)).toFixed(2), "4.58");
    assert.equal(contrast(t("persimmon-200"), over(t("persimmon-500"), 0.16, t("longan-950"))).toFixed(2), "11.04");
  });
});

describe("hex", () => {
  test("toHex fits chroma into sRGB", () => {
    assert.equal(toHex(t("persimmon-500")), "#da7825");
    assert.equal(toHex(t("lychee-500")), "#d04745");
  });
  test("toClippedHex matches Outside's palette", () => {
    assert.equal(toClippedHex(t("bruh-eye")), "#0a0a0a");
    assert.equal(toClippedHex(t("bruh-mouth")), "#ec6055");
    assert.equal(toClippedHex(t("bruh-base")), "#fada5e");
    assert.equal(toClippedHex(t("dragonfruit-50")), "#fff0f8");
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `cd packages/ui && node --test 'tests/*.test.ts'`
Expected: FAIL, `mix` is not exported.

- [ ] **Step 3: Implement the five functions in `oklch.ts`**

`fromRgb` decodes the sRGB transfer curve, then applies Ottosson's linear sRGB to OKLab matrices:

```ts
const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
// hue = atan2(B, A) in degrees, wrapped into 0…360; chroma = hypot(A, B)
```

- [ ] **Step 4: Run the tests**

Run: `cd packages/ui && node --test 'tests/*.test.ts'`
Expected: PASS.

- [ ] **Step 5: Wire tests into the package's check**

In `packages/ui/package.json` add `"test": "node --test 'tests/*.test.ts'"` and append `&& pnpm run test` to `check`.

Run: `pnpm check:theme`
Expected: PASS, ending with the test summary.

- [ ] **Step 6: Commit**

```bash
git add packages/ui/tests/oklch.test.ts
git commit -m "feat(theme): mix colours and paint alpha over a surface" -m "Assisted-by: Claude:claude-fable-5-2" -- packages/ui/src/lib/oklch.ts packages/ui/package.json packages/ui/tests/oklch.test.ts
```

---

### Task 2: One parser for the theme

**Files:**
- Create: `packages/ui/scripts/lib/theme.ts`
- Test: `packages/ui/tests/theme.test.ts`

**Interfaces:**
- Produces:

```ts
export interface ThemeColor { readonly value: string; readonly oklch: Oklch }
export interface Theme {
  readonly colors: ReadonlyMap<string, ThemeColor>;   // literal tokens only, in source order
  readonly radius: Readonly<Record<string, string>>;
  readonly duration: Readonly<Record<string, string>>;
  readonly ease: Readonly<Record<string, string>>;
}
export function parseTheme(css: string): Theme;
export function readTheme(): Theme;                   // parses ../../src/styles/index.css
```

- [ ] **Step 1: Write the failing tests**

```ts
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { parseTheme, readTheme } from "../scripts/lib/theme.ts";

describe("readTheme", () => {
  const theme = readTheme();
  test("reads every literal colour in source order", () => {
    assert.equal(theme.colors.size, 102);
    assert.equal([...theme.colors.keys()][0], "bruh-eye");
    assert.deepEqual(theme.colors.get("lychee-500"), { value: "oklch(0.589 0.173 25.0)", oklch: { l: 0.589, c: 0.173, h: 25 } });
  });
  test("leaves out aliases", () => {
    assert.equal(theme.colors.has("lychee"), false);
  });
  test("reads radii, durations and easings as written", () => {
    assert.deepEqual(theme.radius, { seed: "0.25rem", grape: "0.5rem", lychee: "0.875rem", mango: "1.375rem", pomelo: "2.25rem", orb: "9999px" });
    assert.deepEqual(theme.duration, { blink: "80ms", fast: "150ms", standard: "250ms", slow: "400ms", bloom: "600ms" });
    assert.deepEqual(theme.ease, {
      standard: "cubic-bezier(0.2, 0, 0, 1)",
      entrance: "cubic-bezier(0, 0, 0, 1)",
      exit: "cubic-bezier(0.23, 1, 0.32, 1)",
      bloom: "cubic-bezier(0.34, 1.56, 0.64, 1)",
    });
  });
});

describe("parseTheme", () => {
  test("ignores a token outside @theme and one that isn't a literal", () => {
    const theme = parseTheme("@theme { --color-a-500: oklch(0.5 0.1 20); --color-a: var(--color-a-500); --duration-fast: 150ms; --transition-duration-fast: var(--duration-fast); }\n:root { --color-b-500: oklch(0.6 0.1 20); }");
    assert.deepEqual([...theme.colors.keys()], ["a-500"]);
    assert.deepEqual(theme.duration, { fast: "150ms" });
  });
});
```

- [ ] **Step 2: Run to see them fail**

Run: `cd packages/ui && node --test tests/theme.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `parseTheme` and `readTheme`**

Read only declarations inside the `@theme { … }` block. `--duration-*` and `--ease-*` and `--radius-*` take the value as written; a value starting `var(` is skipped.

- [ ] **Step 4: Run the tests**

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/ui/scripts/lib/theme.ts packages/ui/tests/theme.test.ts
git commit -m "feat(theme): read the theme's tokens with one parser" -m "Assisted-by: Claude:claude-fable-5-2" -- packages/ui/scripts/lib/theme.ts packages/ui/tests/theme.test.ts
```

---

### Task 3: The Swift writer as a module, output unchanged

**Files:**
- Create: `packages/ui/scripts/lib/emit-swift.ts`
- Create: `packages/ui/scripts/lib/write.ts`
- Modify: `packages/ui/scripts/swift-tokens.mjs`
- Test: `packages/ui/tests/emit-swift.test.ts`

**Interfaces:**
- Consumes: `Theme`, `readTheme` (Task 2).
- Produces:
  - `emitSwift(theme: Theme): string`: the whole file `swift-tokens.mjs` writes today.
  - `writeOrCheck(file: string, content: string, check: boolean, regenerate: string): void`: writes the file, or with `check` exits 1 with `"<file> is out of date with the bruhs tokens. Run \`<regenerate>\` and commit it."` when it differs.

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { emitSwift } from "../scripts/lib/emit-swift.ts";
import { readTheme } from "../scripts/lib/theme.ts";

test("emitSwift writes the palette, the roles and the scales", () => {
  const swift = emitSwift(readTheme());
  assert.ok(swift.startsWith("// Generated by bruhs-theme-swift from packages/ui (styles/index.css, src/lib/semantic.ts)."));
  assert.ok(swift.includes("    static let bruhEye = NSColor(displayP3Red: 0.04022, green: 0.04021, blue: 0.04018, alpha: 1)"));
  assert.ok(swift.includes("    static let canvas = appearanceColor(dark: BruhsPalette.longan950, light: BruhsPalette.longan50)"));
  assert.ok(swift.includes("    static let hairline = appearanceColor(dark: BruhsPalette.rambutan100.withAlphaComponent(0.1), light: BruhsPalette.longan950.withAlphaComponent(0.1), darkHighContrast: BruhsPalette.rambutan100.withAlphaComponent(0.25), lightHighContrast: BruhsPalette.longan950.withAlphaComponent(0.25))"));
  assert.ok(swift.includes("    static let textSecondary = Color(nsColor: BruhsNSColor.textSecondary)"));
  assert.ok(swift.includes("    static let lychee: CGFloat = 14"));
  assert.ok(swift.includes("    static let fast: Double = 0.15"));
});
```

- [ ] **Step 2: Run to see it fail**

Expected: FAIL, module not found.

- [ ] **Step 3: Move the generator's body into `emitSwift`, and make `swift-tokens.mjs` a thin command**

`swift-tokens.mjs` keeps its usage (`<output.swift> [--check]`) and its messages. It calls `emitSwift(readTheme())` and `writeOrCheck`.

- [ ] **Step 4: Prove the output did not change**

Run: `node packages/ui/scripts/swift-tokens.mjs apps/storage/native/Sources/Pith/Theme/BruhsTokens.swift --check`
Expected: `bruhs-theme-swift: apps/storage/native/Sources/Pith/Theme/BruhsTokens.swift matches the tokens`

- [ ] **Step 5: Run the tests, then commit**

```bash
git add packages/ui/scripts/lib/emit-swift.ts packages/ui/scripts/lib/write.ts packages/ui/tests/emit-swift.test.ts
git commit -m "refactor(theme): move the Swift writer into a tested module" -m "Assisted-by: Claude:claude-fable-5-2" -- packages/ui/scripts/lib/emit-swift.ts packages/ui/scripts/lib/write.ts packages/ui/scripts/swift-tokens.mjs packages/ui/tests/emit-swift.test.ts
```

---

### Task 4: The role table

**Files:**
- Modify: `packages/ui/src/lib/semantic.ts`
- Create: `packages/ui/scripts/lib/roles.ts`
- Modify: `packages/ui/scripts/lib/emit-swift.ts`, `packages/ui/scripts/verify-tokens.mjs`
- Modify (generated): `apps/storage/native/Sources/Pith/Theme/BruhsTokens.swift`
- Test: `packages/ui/tests/roles.test.ts`, `packages/ui/tests/emit-swift.test.ts`

**Interfaces:**
- Produces, from `semantic.ts`. `TokenRef` keeps its meaning, because `apps/storage/src/lib/map-colors.ts` assigns roles to it:

```ts
export type TokenRef = string | { readonly token: string; readonly alpha: number };
export interface MixRef { readonly mix: readonly [string, string]; readonly weight: number }
export type RoleValue = TokenRef | MixRef;
export interface Role {
  readonly dark: RoleValue;
  readonly light: RoleValue;
  readonly darkHighContrast?: RoleValue;
  readonly lightHighContrast?: RoleValue;
  /** A variable for the component classes only: no utility. */
  readonly internal?: true;
  readonly minContrast?: number; // removed in Task 5
}
export const APPEARANCES = ["dark", "light", "darkHighContrast", "lightHighContrast"] as const;
export type Appearance = (typeof APPEARANCES)[number];
export const surfaceRoles = ["canvas", "surface", "surfaceCard", "surfaceFloating", "surfaceModal"] as const;
export const ringStrengths = { percents: [5, 10, 15, 20], highContrast: 2.5 } as const;
```

- Produces, from `scripts/lib/roles.ts`:

```ts
export function kebab(name: string): string;                          // "textSecondary" → "text-secondary"
export function roleVariable(role: SemanticColor): string;            // "--role-text-secondary"
export function roleUtility(role: SemanticColor): string | null;      // "fg-secondary"; null when internal
export function valueFor(role: SemanticColor, appearance: Appearance): RoleValue; // falls back to dark or light
export function tokensIn(value: RoleValue): string[];                 // the palette tokens a value names
export function cssValue(value: RoleValue): string;
export function resolve(value: RoleValue, theme: Theme, under?: Oklch): Oklch;   // opaque once painted
export function assertRolesExist(theme: Theme, roles?: Record<string, Role>): void;
```

`cssValue` writes `var(--color-x)`, `color-mix(in oklab, var(--color-x) 10%, transparent)`, or `color-mix(in oklab, var(--color-a) 90%, var(--color-b))` for a mix with weight 0.1. `resolve` throws `Role value names --color-<name>, which doesn't exist.` for a missing token, and `An alpha colour needs a surface under it.` when `under` is missing. `roleUtility` maps the three text roles to `fg`, `fg-secondary`, `fg-tertiary`. `assertRolesExist` throws `Role "<name>" (<appearance>) names --color-<token>, which doesn't exist.` for the first bad value. `swift-tokens.mjs`, and `tokens.mjs` from Task 6 on, call it before writing anything.

- [ ] **Step 1: Write the failing tests** (`roles.test.ts`)

```ts
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertRolesExist, cssValue, kebab, resolve, roleUtility, roleVariable, tokensIn, valueFor } from "../scripts/lib/roles.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { toHex } from "../src/lib/oklch.ts";
import { semanticColors, type SemanticColor } from "../src/lib/semantic.ts";

const theme = readTheme();
const names = Object.keys(semanticColors) as SemanticColor[];

describe("the role table", () => {
  test("has 41 roles, 12 of them internal", () => {
    assert.equal(names.length, 41);
    assert.deepEqual(
      names.filter((n) => "internal" in semanticColors[n]).sort(),
      ["accentFillActive", "accentFillHover", "accentSoftHover", "controlRaised", "dangerFillHover", "dangerSoftHover", "dot", "meterLeft", "meterRight", "ring", "scrollbarRaised", "scrollbarRaisedHover"],
    );
  });
  test("names only tokens that exist", () => {
    for (const name of names) for (const appearance of ["dark", "light", "darkHighContrast", "lightHighContrast"] as const) {
      for (const token of tokensIn(valueFor(name, appearance))) assert.ok(theme.colors.has(token), `${name} (${appearance}) names ${token}`);
    }
  });
  test("keeps the values the Swift app already uses", () => {
    assert.equal(semanticColors.text.dark, "rambutan-100");
    assert.deepEqual(semanticColors.hairline.lightHighContrast, { token: "longan-950", alpha: 0.25 });
  });
  test("holds the new values", () => {
    assert.deepEqual(semanticColors.surfaceFloating.dark, { mix: ["longan-800", "longan-700"], weight: 0.1 });
    assert.equal(semanticColors.surfaceFloating.light, "rambutan-50");
    assert.deepEqual(semanticColors.fillHover.darkHighContrast, { token: "rambutan-100", alpha: 0.2 });
    assert.deepEqual(semanticColors.dangerFillHover.dark, { mix: ["lychee-600", "lychee-500"], weight: 0.6 });
    assert.equal(semanticColors.scrollbarRaised.dark, "longan-500");
  });
});

describe("helpers", () => {
  test("name variables and utilities", () => {
    assert.equal(kebab("onAccentFill"), "on-accent-fill");
    assert.equal(roleVariable("textSecondary"), "--role-text-secondary");
    assert.equal(roleUtility("text"), "fg");
    assert.equal(roleUtility("textTertiary"), "fg-tertiary");
    assert.equal(roleUtility("surfaceCard"), "surface-card");
    assert.equal(roleUtility("ring"), null);
  });
  test("fall back to the plain variant", () => {
    assert.equal(valueFor("canvas", "darkHighContrast"), "longan-950");
    assert.equal(valueFor("textSecondary", "lightHighContrast"), "longan-900");
  });
  test("write CSS for each kind of value", () => {
    assert.equal(cssValue("longan-950"), "var(--color-longan-950)");
    assert.equal(cssValue({ token: "rambutan-100", alpha: 0.1 }), "color-mix(in oklab, var(--color-rambutan-100) 10%, transparent)");
    assert.equal(cssValue({ mix: ["longan-800", "longan-700"], weight: 0.1 }), "color-mix(in oklab, var(--color-longan-800) 90%, var(--color-longan-700))");
  });
  test("resolve to the painted colour, and refuse what they can't", () => {
    assert.equal(toHex(resolve(semanticColors.surfaceFloating.dark, theme)), "#2f2924");
    assert.equal(toHex(resolve(semanticColors.hairline.dark, theme, theme.colors.get("longan-950")!.oklch)), "#2b2723");
    assert.throws(() => resolve("guava-500", theme), /--color-guava-500, which doesn't exist/);
    assert.throws(() => resolve({ token: "rambutan-100", alpha: 0.1 }, theme), /needs a surface under it/);
  });
  test("stop a role that names a missing token, by name", () => {
    assert.doesNotThrow(() => assertRolesExist(theme));
    assert.throws(
      () => assertRolesExist(theme, { broken: { dark: "longan-950", light: { mix: ["longan-50", "guava-500"], weight: 0.5 } } }),
      /Role "broken" \(light\) names --color-guava-500, which doesn't exist\./,
    );
  });
});
```

Add to `emit-swift.test.ts`:

```ts
test("emitSwift writes a mixed role as a literal colour and every role once", () => {
  const swift = emitSwift(readTheme());
  assert.ok(swift.includes("    static let surfaceFloating = appearanceColor(dark: NSColor(displayP3Red: 0.18027, green: 0.16235, blue: 0.14368, alpha: 1), light: BruhsPalette.rambutan50)"));
  assert.ok(swift.includes("    static let controlRaised = Color(nsColor: BruhsNSColor.controlRaised)"));
  assert.equal(swift.match(/static let \w+ = appearanceColor\(/g)?.length, 41);
});
```

- [ ] **Step 2: Run to see them fail**

- [ ] **Step 3: Replace the table in `semantic.ts`**

Keep the doc comments on existing roles. The values, in this order:

```ts
export const semanticColors = {
  // Surfaces
  canvas: { dark: "longan-950", light: "longan-50" },
  surface: { dark: "longan-900", light: "longan-100" },
  surfaceCard: { dark: "longan-800", light: "rambutan-50" },
  surfaceFloating: { dark: { mix: ["longan-800", "longan-700"], weight: 0.1 }, light: "rambutan-50" },
  surfaceModal: { dark: "longan-800", light: "rambutan-50" },
  well: { dark: { token: "longan-900", alpha: 0.6 }, light: { token: "longan-100", alpha: 0.55 } },
  scrim: { dark: { token: "longan-950", alpha: 0.7 }, light: { token: "longan-950", alpha: 0.4 } },
  controlRaised: { dark: "longan-700", light: "rambutan-50", internal: true },
  // Text
  text: { dark: "rambutan-100", light: "longan-950", minContrast: 4.5 },
  textSecondary: { dark: "rambutan-400", light: "longan-800", darkHighContrast: "rambutan-300", lightHighContrast: "longan-900", minContrast: 4.5 },
  textTertiary: { dark: "rambutan-500", light: "longan-700", darkHighContrast: "rambutan-400", lightHighContrast: "longan-800", minContrast: 4.5 },
  // Lines and neutral fills
  ring: { dark: "rambutan-100", light: "longan-950", internal: true },
  hairline: { dark: { token: "rambutan-100", alpha: 0.1 }, light: { token: "longan-950", alpha: 0.1 }, darkHighContrast: { token: "rambutan-100", alpha: 0.25 }, lightHighContrast: { token: "longan-950", alpha: 0.25 } },
  fill: { dark: { token: "rambutan-100", alpha: 0.05 }, light: { token: "longan-950", alpha: 0.04 } },
  fillHover: { dark: { token: "rambutan-100", alpha: 0.1 }, light: { token: "longan-950", alpha: 0.1 }, darkHighContrast: { token: "rambutan-100", alpha: 0.2 }, lightHighContrast: { token: "longan-950", alpha: 0.25 } },
  // Accent
  accent: { dark: "persimmon-400", light: "persimmon-700", darkHighContrast: "persimmon-300", lightHighContrast: "persimmon-800", minContrast: 3 },
  accentFill: { dark: "persimmon-500", light: "persimmon-500" },
  accentFillHover: { dark: "persimmon-400", light: "persimmon-400", internal: true },
  accentFillActive: { dark: { mix: ["persimmon-500", "persimmon-600"], weight: 0.5 }, light: { mix: ["persimmon-500", "persimmon-600"], weight: 0.5 }, internal: true },
  onAccentFill: { dark: "longan-950", light: "longan-950" },
  accentSoft: { dark: { token: "persimmon-500", alpha: 0.16 }, light: { token: "persimmon-500", alpha: 0.14 } },
  accentSoftHover: { dark: { token: "persimmon-500", alpha: 0.25 }, light: { token: "persimmon-500", alpha: 0.22 }, internal: true },
  accentSoftText: { dark: "persimmon-200", light: "persimmon-800", minContrast: 4.5 },
  selection: { dark: { token: "persimmon-500", alpha: 0.24 }, light: { token: "persimmon-500", alpha: 0.18 }, darkHighContrast: { token: "persimmon-500", alpha: 0.4 }, lightHighContrast: { token: "persimmon-500", alpha: 0.34 } },
  chartFill: { dark: { token: "persimmon-500", alpha: 0.16 }, light: { token: "persimmon-500", alpha: 0.14 } },
  // Danger and status
  dangerFill: { dark: "lychee-600", light: "lychee-600" },
  dangerFillHover: { dark: { mix: ["lychee-600", "lychee-500"], weight: 0.6 }, light: "lychee-700", internal: true },
  onDangerFill: { dark: "lychee-50", light: "lychee-50" },
  dangerSoft: { dark: { token: "lychee-500", alpha: 0.16 }, light: { token: "lychee-500", alpha: 0.12 } },
  dangerSoftHover: { dark: { token: "lychee-500", alpha: 0.25 }, light: { token: "lychee-500", alpha: 0.2 }, internal: true },
  dangerSoftText: { dark: "lychee-200", light: "lychee-800", minContrast: 4.5 },
  statusNormal: { dark: "pandan-400", light: "pandan-700", darkHighContrast: "pandan-300", lightHighContrast: "pandan-800", minContrast: 3 },
  statusWarning: { dark: "durian-400", light: "durian-800", darkHighContrast: "durian-300", lightHighContrast: "durian-900", minContrast: 3 },
  statusCritical: { dark: "lychee-400", light: "lychee-700", darkHighContrast: "lychee-300", lightHighContrast: "lychee-800", minContrast: 3 },
  // Scroll bars. Raised surfaces point the first pair at the second.
  scrollbar: { dark: "longan-600", light: "longan-600", darkHighContrast: "longan-500", lightHighContrast: "longan-700", minContrast: 3 },
  scrollbarHover: { dark: "longan-500", light: "longan-700", darkHighContrast: "longan-400", lightHighContrast: "longan-800", minContrast: 3 },
  scrollbarRaised: { dark: "longan-500", light: "longan-600", darkHighContrast: "longan-400", lightHighContrast: "longan-700", internal: true },
  scrollbarRaisedHover: { dark: "longan-400", light: "longan-700", darkHighContrast: "longan-300", lightHighContrast: "longan-800", internal: true },
  // Brand texture
  dot: { dark: "longan-700", light: "longan-300", internal: true },
  meterLeft: { dark: "dragonfruit-400", light: "dragonfruit-600", internal: true },
  meterRight: { dark: "pandan-400", light: "pandan-700", internal: true },
} as const satisfies Record<string, Role>;
```

- [ ] **Step 4: Write `roles.ts`, teach `emitSwift` mixes, and keep `verify-tokens.mjs` running**

In `emitSwift`, a mix becomes `NSColor(displayP3Red: r, green: g, blue: b, alpha: 1)` from `toRgb(resolve(value, theme), "p3")` at five decimals. In `verify-tokens.mjs`, replace its existence loop with `assertRolesExist`, and make its contrast loop skip any value that isn't a plain token, as it skips alphas today; Task 5 replaces that loop.

- [ ] **Step 5: Regenerate the Swift file**

Run: `node packages/ui/scripts/swift-tokens.mjs apps/storage/native/Sources/Pith/Theme/BruhsTokens.swift`
Then: `swift build --package-path apps/storage/native`
Expected: `Compiling` then `Build complete!`. No Swift source needs a change.

- [ ] **Step 6: Run the checks**

Run: `pnpm check:theme && pnpm --filter storage test`
Expected: PASS. `verify-tokens` reports 41 roles.

- [ ] **Step 7: Commit**

```bash
git add packages/ui/scripts/lib/roles.ts packages/ui/tests/roles.test.ts
git commit -m "feat(theme): add roles for raised surfaces, fills and control states" -m "Assisted-by: Claude:claude-fable-5-2" -- packages/ui/src/lib/semantic.ts packages/ui/scripts/lib/roles.ts packages/ui/scripts/lib/emit-swift.ts packages/ui/scripts/verify-tokens.mjs packages/ui/tests/roles.test.ts packages/ui/tests/emit-swift.test.ts apps/storage/native/Sources/Pith/Theme/BruhsTokens.swift
```

---

### Task 5: Contrast on every surface

**Files:**
- Modify: `packages/ui/src/lib/semantic.ts` (add `contrastChecks`, drop `minContrast` and `backgroundRoles`)
- Create: `packages/ui/scripts/lib/contrast.ts`
- Modify: `packages/ui/scripts/verify-tokens.mjs`
- Test: `packages/ui/tests/contrast.test.ts`

**Interfaces:**
- Produces, from `semantic.ts`:

```ts
export interface ContrastCheck {
  readonly ink: SemanticColor;                    // the text or mark
  readonly on: SemanticColor | null;              // a fill it sits on, painted over the surface; null for the surface itself
  readonly surfaces: readonly SemanticColor[];    // the surfaces under it
  readonly min: 4.5 | 3;
}
export const contrastChecks: readonly ContrastCheck[];
```

- Produces, from `scripts/lib/contrast.ts`:

```ts
export interface ContrastResult { readonly count: number; readonly failures: readonly string[] }
export function runContrastChecks(theme: Theme, roles?: Record<string, Role>, checks?: readonly ContrastCheck[]): ContrastResult;
```

A failure reads `<ink> on <on> over <surface> (<appearance>) is <ratio>:1; it needs <min>:1.`, or `<ink> on <surface> (<appearance>) is …` when `on` is null. Surfaces are painted over `canvas`; `on` is painted over the surface; the ink is painted over that.

- [ ] **Step 1: Write the failing tests**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { runContrastChecks } from "../scripts/lib/contrast.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { contrastChecks, semanticColors } from "../src/lib/semantic.ts";

const theme = readTheme();

test("every pair passes in every appearance", () => {
  assert.deepEqual(runContrastChecks(theme), { count: 384, failures: [] });
});

test("there are 96 pairs per appearance", () => {
  assert.equal(contrastChecks.reduce((n, c) => n + c.surfaces.length, 0), 96);
});

test("today's floating tone is caught", () => {
  const roles = { ...semanticColors, surfaceFloating: { dark: "longan-700", light: "rambutan-50" } };
  const { failures } = runContrastChecks(theme, roles);
  assert.ok(failures.includes("textSecondary on surfaceFloating (dark) is 3.15:1; it needs 4.5:1."));
  assert.ok(failures.includes("textTertiary on surfaceFloating (dark) is 2.44:1; it needs 4.5:1."));
});
```

- [ ] **Step 2: Run to see them fail**

- [ ] **Step 3: Add `contrastChecks` to `semantic.ts`**

With `S` standing for all five `surfaceRoles`:

| Ink | On | Surfaces | Min |
|---|---|---|---|
| `text`, `textSecondary`, `textTertiary` | none | S | 4.5 |
| `accent`, `statusNormal`, `statusWarning`, `statusCritical` | none | S | 3 |
| `text`, `textSecondary` | `fillHover` | S | 4.5 |
| `text`, `textSecondary` | `selection` | S | 4.5 |
| `textTertiary` | `fill` | S | 4.5 |
| `accentSoftText` | `accentSoft`, `accentSoftHover` | S | 4.5 |
| `dangerSoftText` | `dangerSoft`, `dangerSoftHover` | S | 4.5 |
| `onAccentFill` | `accentFill`, `accentFillHover`, `accentFillActive` | `canvas` | 4.5 |
| `onDangerFill` | `dangerFill`, `dangerFillHover` | `canvas` | 4.5 |
| `text` | `controlRaised` | `canvas` | 4.5 |
| `scrollbar`, `scrollbarHover` | none | `canvas`, `surface` | 3 |
| `scrollbarRaised`, `scrollbarRaisedHover` | none | `surfaceCard`, `surfaceFloating`, `surfaceModal` | 3 |

Remove `minContrast` from `Role` and every role, and remove `backgroundRoles`. Run `grep -rn "minContrast\|backgroundRoles" apps packages --include='*.ts' --include='*.tsx' --include='*.mjs'` and expect matches only in files this task edits.

- [ ] **Step 4: Implement `runContrastChecks`, and call it from `verify-tokens.mjs`**

`verify-tokens.mjs` still checks that every token fits Display P3 and that every role names real tokens. Its last line becomes `verify-tokens: 102 colours fit Display P3; 41 roles resolve; 384 contrast checks pass`.

- [ ] **Step 5: Run the checks**

Run: `pnpm check:theme && pnpm --filter storage test`
Expected: PASS, with the new `verify-tokens` line.

- [ ] **Step 6: Commit**

```bash
git add packages/ui/scripts/lib/contrast.ts packages/ui/tests/contrast.test.ts
git commit -m "feat(theme): check contrast on every surface and soft fill" -m "Assisted-by: Claude:claude-fable-5-2" -- packages/ui/src/lib/semantic.ts packages/ui/scripts/lib/contrast.ts packages/ui/scripts/verify-tokens.mjs packages/ui/tests/contrast.test.ts
```

---

### Task 6: The role stylesheet

**Files:**
- Create: `packages/ui/scripts/lib/emit-roles-css.ts`
- Create: `packages/ui/scripts/tokens.mjs`
- Create (generated): `packages/ui/src/styles/roles.css`
- Modify: `packages/ui/package.json` (bin, `check`)
- Test: `packages/ui/tests/emit-roles-css.test.ts`

**Interfaces:**
- Produces: `emitRolesCss(): string`.
- Produces the command `bruhs-theme-tokens <target> [file] [--check]`. Targets added here: `roles-css` (default file `src/styles/roles.css` in the package) and `swift <file>`. Unknown target or missing file: usage on stderr, exit 2. Tasks 8 and 9 add `json` and `palette-ts`.

The stylesheet, in this order, all inside `@layer base` except the last block:

1. `:root, [data-theme="dark"]`: `color-scheme: dark`, `--ring-5: 5%` to `--ring-20: 20%`, then every role's dark value.
2. `[data-theme="light"]`: `color-scheme: light`, then every role's light value.
3. `[data-theme="system"] { color-scheme: light dark; }`
4. `@media (prefers-color-scheme: light) { [data-theme="system"] { … every light value … } }`
5. `@media (prefers-contrast: more)`: for `:root, [data-theme="dark"]` the rings at 12.5%, 25%, 37.5% and 50% and the dark overrides; for `[data-theme="light"]` the light overrides. An override block holds only roles that have that variant.
6. `@media (prefers-contrast: more) and (prefers-color-scheme: light) { [data-theme="system"] { light overrides } }`
7. `:root[data-contrast="more"], [data-theme="dark"][data-contrast="more"], :root[data-contrast="more"] [data-theme="dark"]`: the boosted rings and dark overrides.
8. `[data-theme="light"][data-contrast="more"], :root[data-contrast="more"] [data-theme="light"]`: the boosted rings and light overrides.
9. `@media (prefers-color-scheme: light) { [data-theme="system"][data-contrast="more"], :root[data-contrast="more"] [data-theme="system"] { light overrides } }`
10. Outside the layer: `@theme inline { --color-<utility>: var(--role-<name>); }`, one line per public role.

The first line is `/* Generated by bruhs-theme-tokens from src/lib/semantic.ts. Change the roles there and regenerate. */`.

- [ ] **Step 1: Write the failing tests**

```ts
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
```

- [ ] **Step 2: Run to see them fail**

- [ ] **Step 3: Implement `emitRolesCss` and `scripts/tokens.mjs`**

`tokens.mjs` is a thin command over `writeOrCheck`. The regenerate hint for `roles-css` is `node packages/ui/scripts/tokens.mjs roles-css`.

- [ ] **Step 4: Generate the file and wire the drift check**

Run: `node packages/ui/scripts/tokens.mjs roles-css`
In `package.json`: add `"bruhs-theme-tokens": "./scripts/tokens.mjs"` to `bin`, and insert `node scripts/tokens.mjs roles-css --check &&` into `check` before the tests.

Run: `pnpm check:theme`
Expected: PASS. The file isn't imported yet, so nothing renders differently.

- [ ] **Step 5: Commit**

```bash
git add packages/ui/scripts/lib/emit-roles-css.ts packages/ui/scripts/tokens.mjs packages/ui/src/styles/roles.css packages/ui/tests/emit-roles-css.test.ts
git commit -m "feat(theme): generate the roles as CSS for dark, light and contrast" -m "Assisted-by: Claude:claude-fable-5-2" -- packages/ui/scripts/lib/emit-roles-css.ts packages/ui/scripts/tokens.mjs packages/ui/src/styles/roles.css packages/ui/package.json packages/ui/tests/emit-roles-css.test.ts
```

---

### Task 7: The theme on roles

This is the task that changes what dark apps look like. The twelve changes in the spec all land here.

**Files:**
- Modify: `packages/ui/src/styles/index.css`, `packages/ui/src/styles/components.css`, `packages/ui/src/styles/bundle.css`, `packages/ui/scripts/verify-bundle.mjs`
- Test: `packages/ui/tests/styles.test.ts`

**Interfaces:**
- Consumes: `roles.css` (Task 6), `roleUtility`, `roleVariable` (Task 4).
- Produces: the ring expression used everywhere a ring is drawn, `color-mix(in oklab, var(--role-ring) var(--ring-10), transparent)`, with the strength variable that matches.

- [ ] **Step 1: Write the failing tests**

```ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { roleUtility, roleVariable } from "../scripts/lib/roles.ts";
import { readTheme } from "../scripts/lib/theme.ts";
import { semanticColors, type SemanticColor } from "../src/lib/semantic.ts";

const read = (name: string) => readFileSync(new URL(`../src/styles/${name}`, import.meta.url), "utf8");
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const components = strip(read("components.css"));
const index = strip(read("index.css"));
const baseLayers = [...index.matchAll(/@layer base \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("\n");
const roles = Object.keys(semanticColors) as SemanticColor[];

describe("the theme's own styles", () => {
  test("name no palette colour and no white", () => {
    for (const [file, css] of [["components.css", components], ["index.css base layers", baseLayers]] as const) {
      assert.deepEqual(css.match(/var\(--color-[a-z]+-\d+\)/g) ?? [], [], file);
      assert.deepEqual(css.match(/\bwhite\b(?!-space)/g) ?? [], [], file);
    }
  });
  test("use only roles that exist", () => {
    const known = new Set(roles.map(roleVariable));
    for (const used of new Set(`${components}\n${baseLayers}`.match(/--role-[\w-]+/g))) assert.ok(known.has(used), `${used} is not a role`);
  });
  test("use every internal role", () => {
    for (const role of roles.filter((r) => "internal" in semanticColors[r])) assert.ok(components.includes(roleVariable(role)), `${role} is unused`);
  });
  test("import the roles and leave color-scheme to them", () => {
    assert.ok(index.includes('@import "./roles.css";'));
    assert.equal(baseLayers.includes("color-scheme"), false);
  });
  test("keep --surface-ring a percentage an app can override", () => {
    assert.ok(components.includes("color-mix(in oklab, var(--role-ring) var(--surface-ring), transparent)"));
    assert.ok(components.includes("--surface-ring: var(--ring-5);"));
  });
  test("give the dialog backdrop a literal to fall back on", () => {
    const fallback = components.match(/var\(--role-scrim, oklch\(([\d.]+) ([\d.]+) ([\d.]+) \/ 0\.7\)\)/);
    assert.ok(fallback, "the backdrop has no literal fallback");
    const canvas = readTheme().colors.get("longan-950")!.oklch;
    assert.deepEqual(fallback.slice(1).map(Number), [canvas.l, canvas.c, canvas.h]);
  });
});

describe("the compiled bundle", () => {
  test("safelists every role utility", () => {
    // Every brace group that lists role utilities must list all of them.
    const groups = [...read("bundle.css").matchAll(/\{([^{}]*\bcanvas\b[^{}]*)\}/g)].map((m) => m[1].split(","));
    assert.ok(groups.length >= 3, "bundle.css has no role safelist");
    const utilities = roles.map(roleUtility).filter((u) => u !== null);
    assert.equal(utilities.length, 29);
    for (const group of groups) for (const utility of utilities) assert.ok(group.includes(utility), `a safelist group is missing ${utility}`);
  });
});
```

- [ ] **Step 2: Run to see them fail**

- [ ] **Step 3: Move `index.css` onto roles**

Add `@import "./roles.css";` before the components import. In the base layers: remove `color-scheme: dark`; body becomes `var(--role-canvas)` and `var(--role-text)`; the focus ring `var(--role-accent)`; scroll bars `var(--role-scrollbar)` and, on hover, `var(--role-scrollbar-hover)`.

- [ ] **Step 4: Move `components.css` onto roles**

`R(n)` below means `color-mix(in oklab, var(--role-ring) var(--ring-n), transparent)`.

| Selector | Property | Value |
|---|---|---|
| `.btn-primary` | background, ring | `--role-accent-fill` |
| | color | `--role-on-accent-fill` |
| `.btn-primary:hover` | background, ring | `--role-accent-fill-hover` |
| `.btn-primary:active` | background, ring | `--role-accent-fill-active` |
| `.btn-soft` | background, color | `--role-accent-soft`, `--role-accent-soft-text` |
| | ring | `color-mix(in oklab, var(--role-accent) 20%, transparent)` |
| `.btn-soft:hover` | background | `--role-accent-soft-hover` |
| `.btn-outline` | color, ring | `--role-text`, `R(15)` |
| `.btn-ghost` | color | `--role-text` |
| `.btn-outline:hover`, `.btn-ghost:hover` | background, color | `--role-fill-hover`, `--role-text` |
| `.btn-danger` | background, ring | `--role-danger-fill` |
| | color | `--role-on-danger-fill` |
| `.btn-danger:hover` | background, ring | `--role-danger-fill-hover` |
| `.btn-soft-danger` | background, color | `--role-danger-soft`, `--role-danger-soft-text` |
| | ring | `color-mix(in oklab, var(--role-status-critical) 20%, transparent)` |
| `.btn-soft-danger:hover` | background | `--role-danger-soft-hover` |
| danger buttons, focus | outline colour | `--role-status-critical` |
| `.input` | background, ring, color | `--role-fill`, `R(10)`, `--role-text` |
| `.input::placeholder` | color | `--role-text-tertiary` |
| `.input:focus-visible` | outline | `--role-accent` |
| `.input[aria-invalid]` | background, ring | `--role-status-critical` at 5% and at 40% |
| | focus outline | `--role-status-critical` |
| surfaces | ring | `color-mix(in oklab, var(--role-ring) var(--surface-ring), transparent)` |
| `.surface-panel` | `--surface-ring`, background | `var(--ring-5)`, `--role-surface` |
| `.surface-card` | | `var(--ring-10)`, `--role-surface-card` |
| `.surface-floating` | | `var(--ring-15)`, `--role-surface-floating` |
| `.surface-modal` | | `var(--ring-20)`, `--role-surface-modal` |
| `.surface-well` | | `var(--ring-5)`, `--role-well` |
| `.surface-interactive:hover` | `--surface-ring` | `var(--ring-15)` |
| `.surface-panel.surface-interactive:hover` | background | `--role-surface-card` |
| `.dialog` | background, ring, color | `--role-surface-modal`, `R(20)`, `--role-text` |
| `.dialog::backdrop` | background | `var(--role-scrim, oklch(0.18 0.01 65 / 0.7))` |
| `.popover`, `.tooltip` | background, ring, color | `--role-surface-floating`, `R(15)`, `--role-text` |
| `.menu-item` | color | `--role-text` |
| `.menu-item`, highlighted or hovered | background, color | `--role-fill-hover`, `--role-text` |
| `.kbd` | background, both rings, color | `--role-surface-card`, `R(10)`, `--role-text` |
| `.code-block` | background, ring, color | `--role-surface`, `R(5)`, `--role-text` |
| `.code-inline` | background, color | `--role-fill`, `--role-text` |
| `.segmented` | background, ring | `--role-fill`, `R(10)` |
| `.segmented-item` | color | `--role-text-secondary`; hovered `--role-text` |
| `.segmented-item`, selected | background, ring, color | `--role-control-raised`, `R(10)`, `--role-text` |
| `.dither-rule` | dot | `var(--dither-color, var(--role-dot))` |
| `.braille-meter > i` | background | `--role-dot`; lit `var(--meter-left, var(--role-meter-left))` and `var(--meter-right, var(--role-meter-right))` |
| `.empty-state p` | color | `--role-text-secondary` |

Add one rule: `.surface-card, .surface-floating, .surface-modal, .dialog, .popover, .tooltip` set `--role-scrollbar: var(--role-scrollbar-raised)` and `--role-scrollbar-hover: var(--role-scrollbar-raised-hover)`.

- [ ] **Step 5: Safelist the role utilities and expect them in the bundle**

In `bundle.css`, add `@source inline` lines for the 29 utilities: with `bg`, `text`, `border`, `ring`, `inset-ring`, `outline`, `divide`, `fill`, `stroke` and `decoration`; with `hover:`, `focus-visible:`, `active:` and `disabled:` on `bg`, `text`, `border`, `ring`, `inset-ring` and `outline`; and with the opacities `5, 10, 15, 20, 25, 30, 40, 50` on `bg`, `text`, `border`, `ring` and `inset-ring`. In `verify-bundle.mjs`, add to `expected`: `bg-canvas`, `text-fg`, `text-fg-secondary`, `border-hairline`, `bg-surface-floating`, `bg-fill-hover`, `inset-ring-accent`.

- [ ] **Step 6: Run the theme's checks**

Run: `pnpm check:theme`
Expected: PASS, with `verify-bundle` naming seven more classes than in Task 0.

- [ ] **Step 7: Run every web app's check**

Run: `pnpm check:design && pnpm check:www && pnpm check:domains && pnpm check:ai && pnpm check:storage && pnpm check:outside-site`
Expected: each passes, or fails exactly as it did in Task 0 Step 3.

- [ ] **Step 8: Commit**

```bash
git add packages/ui/tests/styles.test.ts
git commit -m "feat(theme): move the component classes and document defaults onto roles" -m "Menus, popovers and tooltips take a darker surface so secondary and tertiary text pass 4.5:1 on them. Scroll thumbs on raised surfaces, the hovered Delete button and the pressed primary button move for the same reason. The spec lists all twelve changes to dark." -m "Assisted-by: Claude:claude-fable-5-2" -- packages/ui/src/styles/index.css packages/ui/src/styles/components.css packages/ui/src/styles/bundle.css packages/ui/scripts/verify-bundle.mjs packages/ui/tests/styles.test.ts
```

---

### Task 8: The token file, and the site reading it

**Files:**
- Create: `packages/ui/scripts/lib/emit-tokens-json.ts`
- Create (generated): `packages/ui/src/lib/tokens.json`
- Modify: `packages/ui/scripts/tokens.mjs`, `packages/ui/package.json` (exports, `check`)
- Modify: `apps/design/src/utils/theme-tokens.ts`
- Test: `packages/ui/tests/emit-tokens-json.test.ts`

**Interfaces:**
- Produces: `emitTokensJson(theme: Theme, version: string): string`, two-space JSON ending in a newline, with these keys in this order:

```ts
{
  version: string,
  colors: Record<string, { value: string; oklch: [number, number, number]; hex: string; p3: [number, number, number] }>,
  roles: Record<string, { variable: string; utility: string | null; internal: boolean; dark: RoleValue; light: RoleValue; darkHighContrast?: RoleValue; lightHighContrast?: RoleValue }>,
  rings: { percents: [5, 10, 15, 20]; highContrast: 2.5 },
  radius: Record<string, string>, duration: Record<string, string>, ease: Record<string, string>,
}
```

`hex` is `toHex`. `p3` is `toRgb(…, "p3")` at five decimals. The target is `json`, default file `src/lib/tokens.json`. The package exports it as `./tokens.json`.

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Run to see it fail**

- [ ] **Step 3: Implement the writer and the `json` target; generate; export; add the drift check**

Run: `node packages/ui/scripts/tokens.mjs json`
In `package.json`: add `"./tokens.json": "./src/lib/tokens.json"` to `exports` and `node scripts/tokens.mjs json --check &&` to `check`. The version passed is the package's own.

- [ ] **Step 4: Make the site read it**

`colorToken(name: string): string` in `apps/design/src/utils/theme-tokens.ts` keeps its signature and its error message, and returns `tokens.colors[name].value` from `@bruhs/theme/tokens.json` instead of matching the stylesheet.

- [ ] **Step 5: Check, and confirm the site's output did not change**

Run: `pnpm check:theme && pnpm check:design && pnpm --filter design build`
Then: `grep -c "oklch(0.8924 0.1454 94.78)" apps/design/.vercel/output/static/bruhs/index.html`
Expected: checks pass and the count is at least 1 (the logo page still prints the literal).

- [ ] **Step 6: Commit**

```bash
git add packages/ui/scripts/lib/emit-tokens-json.ts packages/ui/src/lib/tokens.json packages/ui/tests/emit-tokens-json.test.ts
git commit -m "feat(theme): write a token file and read it from the site" -m "Assisted-by: Claude:claude-fable-5-2" -- packages/ui/scripts/lib/emit-tokens-json.ts packages/ui/scripts/tokens.mjs packages/ui/src/lib/tokens.json packages/ui/package.json packages/ui/tests/emit-tokens-json.test.ts apps/design/src/utils/theme-tokens.ts
```

---

### Task 9: Outside's palette from the generator

**Files:**
- Create: `packages/ui/scripts/lib/emit-palette-ts.ts`
- Modify: `packages/ui/scripts/tokens.mjs`
- Modify: `apps/outside/package.json`, `apps/outside/README.md`
- Delete: `apps/outside/scripts/sync-brand.py`
- Test: `packages/ui/tests/emit-palette-ts.test.ts`

**Interfaces:**
- Produces: `emitPaletteTs(theme: Theme): string`, and the target `palette-ts <file>`.

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { emitPaletteTs } from "../scripts/lib/emit-palette-ts.ts";
import { readTheme } from "../scripts/lib/theme.ts";

test("emitPaletteTs writes the file Outside already has", () => {
  const lines = emitPaletteTs(readTheme()).split("\n");
  assert.deepEqual(lines.slice(0, 5), [
    "// Generated from packages/ui/src/styles/index.css by pnpm sync:brand.",
    "export const palette = {",
    "  'bruh-eye': '#0a0a0a',",
    "  'bruh-mouth': '#ec6055',",
    "  'bruh-base': '#fada5e',",
  ]);
  assert.deepEqual(lines.slice(-2), ["} as const;", ""]);
  assert.equal(lines.length, 106);
});
```

- [ ] **Step 2: Run to see it fail**

- [ ] **Step 3: Implement it with `toClippedHex`, and add the target**

- [ ] **Step 4: Prove the committed file is unchanged**

Run: `node packages/ui/scripts/tokens.mjs palette-ts apps/outside/src/theme/palette.ts --check`
Expected: a "matches the tokens" line, exit 0. If one hex differs by a single step, the rounding is not half to even.

- [ ] **Step 5: Switch Outside over**

In `apps/outside/package.json`: `sync:brand` becomes `node ../../packages/ui/scripts/tokens.mjs palette-ts src/theme/palette.ts`, and the `python3 scripts/sync-brand.py --check` at the end of `check` becomes the same command with `--check`. Delete the Python script. Update the sentence in `apps/outside/README.md` that names it.

Run: `pnpm --filter outside run sync:brand && git status --short apps/outside/src/theme/palette.ts`
Expected: no output from `git status`.

Run: `pnpm check:outside`
Expected: PASS, or failing exactly as before this task for reasons outside it.

- [ ] **Step 6: Commit**

```bash
git add packages/ui/scripts/lib/emit-palette-ts.ts packages/ui/tests/emit-palette-ts.test.ts
git rm -q apps/outside/scripts/sync-brand.py
git commit -m "refactor(outside): generate the palette with the theme's generator" -m "Assisted-by: Claude:claude-fable-5-2" -- packages/ui/scripts/lib/emit-palette-ts.ts packages/ui/scripts/tokens.mjs packages/ui/tests/emit-palette-ts.test.ts apps/outside/package.json apps/outside/README.md apps/outside/scripts/sync-brand.py
```

---

### Task 10: Pith's disk map and the storage web app on the theme's roles

**Files:**
- Modify: `apps/storage/native-web/index.html`, `apps/storage/native-web/styles.css`, `apps/storage/src/styles.css`
- Modify: `apps/storage/tests/map-colors.test.ts`
- Modify: every file under `apps/storage/src` that `grep -rln -- "--role-" apps/storage/src` lists

- [ ] **Step 1: Follow the system in the disk map**

`<html lang="en">` becomes `<html lang="en" data-theme="system">` in `native-web/index.html`.

- [ ] **Step 2: Delete what the theme now provides from `native-web/styles.css`**

Delete every `--role-*` declaration, in all four blocks, and the comment that explains them. Delete `color-scheme: light dark`. Keep `--kind-other` in the light block. Delete the scroll bar rules, the `body` colour, the `:focus-visible` rule, and the whole `@layer components` block that restyles `.tooltip`, `.surface-floating` and `.menu-item` for light. Keep the font override, the `text-body-sm` utility, the height and transparent background rules, and `hatched`.

- [ ] **Step 3: Drop the test that pinned the deleted CSS**

In `tests/map-colors.test.ts`, delete the `describe("native-web role variables", …)` block and the helpers only it used. The other tests stay, including the one that reads `--kind-other` from `native-web/styles.css`.

- [ ] **Step 4: Use the roles in the web app**

Replace each `…-(--role-<name>,<fallback>)` with the role utility:

| Was | Becomes |
|---|---|
| `text-(--role-text,…)` | `text-fg` |
| `text-(--role-text-secondary,…)` | `text-fg-secondary` |
| `text-(--role-text-tertiary,…)` | `text-fg-tertiary` |
| `text-(--role-status-critical,…)` | `text-status-critical` |
| `bg-(--role-selection,…)`, with any variant kept | `bg-selection` |
| any other property, same pattern | that property with the role's utility name |

In `apps/storage/src/styles.css`, delete the `.menu-item[data-selected]` rule and its comment: the theme's rows already use the text role.

Run: `grep -rn -- "--role-" apps/storage/src apps/storage/native-web | grep -v "var(--role-"`
Expected: no lines with a fallback left.

- [ ] **Step 5: Check**

Run: `pnpm check:storage`
Expected: PASS.

- [ ] **Step 6: Confirm the disk map's stylesheet carries the theme's roles once**

Run: `pnpm --filter storage exec vite build --config vite.native.config.ts`
Expected: it writes `pith.css` and `pith.js` into the `web` folder it names.

Run: `grep -o "\-\-role-text:" <that folder>/pith.css | wc -l`
Expected: 3 or more (dark, light, system). `grep -c "data-theme" <that folder>/pith.css` is at least 1.

- [ ] **Step 7: Commit**

```bash
git commit -m "refactor(storage): take the disk map's roles from the theme" -m "Assisted-by: Claude:claude-fable-5-2" -- apps/storage/native-web/index.html apps/storage/native-web/styles.css apps/storage/src/styles.css apps/storage/tests/map-colors.test.ts <each file changed in Step 4>
```

---

### Task 11: `apps/ai` rings that follow contrast

**Files:**
- Modify: `apps/ai/app/root.tsx`, `apps/ai/app/components/messages/bruh-message.tsx`, `apps/ai/app/components/chat/input.tsx`, `apps/ai/app/components/messages/user-message.tsx`

- [ ] **Step 1: Replace the four literals**

`[--surface-ring:10%]` becomes `[--surface-ring:var(--ring-10)]`, keeping each one's `hover:` or `group-hover:` variant.

Run: `grep -rn "surface-ring:10%" apps/ai/app`
Expected: no output.

- [ ] **Step 2: Check and commit**

Run: `pnpm check:ai`
Expected: PASS.

```bash
git commit -m "fix(ai): strengthen hovered rings with increased contrast" -m "Assisted-by: Claude:claude-fable-5-2" -- apps/ai/app/root.tsx apps/ai/app/components/messages/bruh-message.tsx apps/ai/app/components/chat/input.tsx apps/ai/app/components/messages/user-message.tsx
```

---

### Task 12: The Appearance page

**Files:**
- Create: `apps/design/src/components/KitchenSink.astro`
- Create: `apps/design/src/pages/appearance.astro`
- Modify: `apps/design/src/components/Sidebar.astro` (add `{ label: "Appearance", href: "/appearance" }` after Colors)
- Modify: `apps/design/src/pages/index.astro` (a tile after Colors, in the existing tile pattern)

**Interfaces:**
- Consumes: `@bruhs/theme/tokens.json` (Task 8), the role utilities.
- Produces: `KitchenSink.astro` with one prop, `label: string`. It renders every component class once, using role utilities only (`bg-canvas`, `text-fg`, `text-fg-secondary`, `text-fg-tertiary`, `text-status-critical`, `border-hairline`, `bg-status-normal`).

The markup to reproduce is the column in `docs/superpowers/specs/2026-11-24-bruhs-complete-system/roles-appearances.html`: text tiers, a panel holding a card and a well, the six button tones and a disabled one, a field and an invalid field with its message, a segmented control, keys and inline code, a menu with a highlighted row and shortcut hints, two tooltips, a dialog, a code block and three status marks. Leave out the "hovered" and "pressed" forced-state buttons. Give the dialog `open`, `static`, `m-0` and `w-full`, and stop its entrance transition on this page.

- [ ] **Step 1: Build `KitchenSink.astro`**

- [ ] **Step 2: Build the page**

A header in the pattern of the other pages (`text-display-sm`, then one lead paragraph). Then four islands in a grid that is one column below `md` and two from `md`: `data-theme="dark"`, `data-theme="light"`, `data-theme="dark" data-contrast="more"`, `data-theme="light" data-contrast="more"`, each a `KitchenSink` with `rounded-lychee` and `overflow-hidden`. Their labels: "Dark", "Light", "Dark, increased contrast", "Light, increased contrast".

Then a section "Choosing an appearance" with the table from the spec, and a section "Roles" listing each public role from `tokens.json`: its name, its utility, its dark and light values in words (`longan-950`, `rambutan-100 at 10%`, `90% longan-800, 10% longan-700`), and a swatch for each, drawn inside small `data-theme` islands with `background: var(<variable>)`.

Copy for the lead: "One set of classes renders in dark, light and increased contrast. Dark is the default. An app opts in to light with one attribute."

- [ ] **Step 3: Check**

Run: `pnpm check:design`
Expected: PASS, lint included.

- [ ] **Step 4: Look at it at six widths**

Build the site and serve it as in Task 0 Step 4. Capture `/appearance` with `--window-size=<w>,7000` for `w` in 320, 390, 768, 1024, 1280, 1920. Read each picture.
Expected: no horizontal scroll, nothing clipped, every piece of text readable in all four islands. Fix what isn't, and capture again.

- [ ] **Step 5: Commit**

```bash
git add apps/design/src/components/KitchenSink.astro apps/design/src/pages/appearance.astro
git commit -m "feat(design): show every component in all four appearances" -m "Assisted-by: Claude:claude-fable-5-2" -- apps/design/src/components/KitchenSink.astro apps/design/src/pages/appearance.astro apps/design/src/components/Sidebar.astro apps/design/src/pages/index.astro
```

---

### Task 13: The guide, the changelog and the version

**Files:**
- Modify: `packages/ui/AGENTS.md`, `packages/ui/README.md`, `packages/ui/package.json` (version `0.5.0`)
- Create: `packages/ui/CHANGELOG.md`
- Modify (generated): `packages/ui/src/lib/tokens.json`

- [ ] **Step 1: Update `AGENTS.md`**

Keep its voice: short complete sentences, tables for values.

- **Section 3, Color vocabulary.** Add "Roles": the two tables from the spec (surfaces and text; accent, danger and status) with utilities, and the rule "Use role utilities in any app that supports light. Raw longan and rambutan utilities and white rings are dark-only."
- **A new section after 3, "Appearance".** The attribute table from the spec. Dark is the default, light is opt-in, increased contrast follows the system. An island is any element with `data-theme`.
- **Section 6, Elevation.** The surface table names roles. Floating is "between card and `longan-700`". Rings are 5, 10, 15 and 20% of the ring ink, 2.5 times stronger with increased contrast, available as `--ring-5` to `--ring-20`.
- **Section 12, Global document setup.** The theme sets the page colours from roles and no longer pins `color-scheme`.
- **Section 13, Accessibility.** Add: "On a row that can be hovered or selected, use secondary text at most. Tertiary text is not checked there."
- **Section 15, Opacity conventions.** The white ring rows become the ring strengths.
- **Section 18, Native Mac apps.** The `BruhsColor` row says roles now include raised surfaces, fills and control states.
- Renumber the sections and every cross-reference to them.

- [ ] **Step 2: Update `README.md`, write the changelog, bump the version**

`README.md`, under "What you get": add roles, the three appearances and `bruhs-theme-tokens`. `CHANGELOG.md` starts with a `0.5.0` entry dated 2026-11-24 in three parts: Added (roles in CSS, light and increased contrast, `bruhs-theme-tokens`, `tokens.json`, the Appearance page), Changed (the twelve dark changes, in the spec's words), Removed (nothing an app imports). Set `"version": "0.5.0"` and add `CHANGELOG.md` to `files`.

- [ ] **Step 3: Regenerate the token file, check, commit**

Run: `node packages/ui/scripts/tokens.mjs json && pnpm check:theme && pnpm check:design`
Expected: PASS. The Agents page and `llms.txt` render the new guide.

```bash
git add packages/ui/CHANGELOG.md
git commit -m "docs(theme): document roles and appearances, release 0.5.0" -m "Assisted-by: Claude:claude-fable-5-2" -- packages/ui/AGENTS.md packages/ui/README.md packages/ui/CHANGELOG.md packages/ui/package.json packages/ui/src/lib/tokens.json
```

---

### Task 14: Prove it

No commit unless a step finds something to fix.

- [ ] **Step 1: Screenshot every site page again**

Repeat Task 0 Step 4 into `$SCRATCH/shots/after/`.

- [ ] **Step 2: Compare**

With Python and Pillow, for each page print the bounding box of pixels that differ by more than 2 in any channel, and save a picture with those pixels marked. Read each marked picture.
Expected: differences only where the twelve changes apply (menus, popovers and tooltips on `/overlays`, `/elevation`, `/surfaces` and `/`; keys and code text on `/code` and `/`; segmented controls, fields and buttons wherever shown), plus the spinner on `/feedback` and the cursor on `/`, which animate. `/appearance` is new and has no "before". Anything else is a regression: fix it in the task that caused it, and repeat.

- [ ] **Step 3: Run every check**

Run: `pnpm check:theme && pnpm check:design && pnpm check:www && pnpm check:domains && pnpm check:ai && pnpm check:storage && pnpm check:outside-site && pnpm check:outside && pnpm check:api`
Expected: each passes, or fails exactly as in Task 0 Step 3.

- [ ] **Step 4: Run Pith's checks**

Run: `pnpm check:pith`
Expected: PASS. If the Rust or integration tests fail in files listed under Global constraints as someone else's, report that and run the rest by hand: the Swift token check, `swift test --disable-keychain --package-path apps/storage/native -Xswiftc -warnings-as-errors`, and the `native-web` type check and lints.

- [ ] **Step 5: See the disk map in light and dark**

Check the frontmost app first. Then `pnpm build:pith` and `apps/storage/native/.build/Pith.app/Contents/MacOS/Pith --ui-audit "$SCRATCH/pith-audit"`. Read the Disk captures in light and dark.
Expected: text, hairlines and rows as before; the hover card and tooltips with the new ring in light and the new surface in dark. If Pith can't be built here, say so and leave this step for the person, naming it in the report.

- [ ] **Step 6: Report**

List the commits, the checks run with their results, the before and after pictures for the four visible fixes, and anything left for the person: the push, and Pith's next release carrying the hover card change.
