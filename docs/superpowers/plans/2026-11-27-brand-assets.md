# Brand assets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One generator in `@bruhs/theme` writes and checks every web app's favicons, app icons, manifest, logo files and card, and the Logo page carries the logo rules.

**Architecture:** Pure string builders in `src/lib/brand.ts` (exported `./brand`), the card renderer moved to `src/lib/brand-card.ts` (`./brand/card`), and a command `bruhs-theme-brand` (`scripts/brand.mjs`, loading the TypeScript through `scripts/load.mjs`) that renders PNGs with resvg and writes or checks a folder.

**Tech Stack:** Node 26 `node --test`, TypeScript run by type stripping in a checkout and compiled to `dist/tokens` for an installed copy, `@resvg/resvg-js` and `satori` as optional peers, Astro 7, TanStack Start, React Router.

**Spec:** `docs/superpowers/specs/2026-11-27-brand-assets-design.md`

## Global Constraints

- Colors come from `src/lib/tokens.json` by name: `bruh-base`, `bruh-eye`, `bruh-mouth`, `longan-950`, `rambutan-100`, `rambutan-400`, `rambutan-500`. No hex is typed by hand.
- Geometry comes from `bruhGeometry` in `src/lib/logo.ts`.
- Large cut: eyes and mouth `ry` 10, eye `rx` 40. Small cut: `ry` 20, eye `rx` 44, mouth `rx` 120.
- App icon: `longan-950` square, the Bruh's diameter 62.5% of the side.
- Pith's `native/Brand/` files stay byte-identical.
- The design site's `dist/og/*.png` stay byte-identical.
- UI copy follows `packages/ui/AGENTS.md` section 17. Docs spell "color".
- Commits: Conventional Commits, `Assisted-by: Claude:claude-opus-5-5`, staged by explicit path.

## Review Focus

1. An installed copy (under `node_modules`) runs the command: it must load the compiled `dist/tokens/src/lib/brand.js`, not the `.ts`.
2. The command run where `@resvg/resvg-js` is missing must say what to install, not throw a resolution stack.
3. `--check` on a folder with an extra unrelated file (an app's own fonts) must pass: only the files it writes are compared.
4. PNG output must be the same bytes on Linux CI and on a Mac, or every app's check fails in CI.
5. A head that links `favicon.svg` before `favicon.ico` lets Chrome pick the ICO; the guide's order must be ICO first with `sizes="32x32"`, then SVG.

---

### Task 1: The generator

**Files:** Create `packages/ui/src/lib/brand.ts`, `packages/ui/tests/brand.test.ts`. Modify `packages/ui/package.json` (export `./brand`).

**Produces:** `brandColors`, `bruhFeatures(cx, cy, radius, { variant?, cut?, ry? }): Ellipse[]`, `bruhSvg({ variant?, cut?, colors? }): string`, `appIconSvg(size): string`, `webManifest({ name, shortName? }): string`, `icoOf(pngs: { size: number; data: Uint8Array }[]): Uint8Array`, `CUTS`.

- [ ] Tests: colors equal the token file's hex; large-cut `bruhSvg()` draws the geometry's numbers; small cut draws ry 20 and eye rx 44; `bruhFeatures(512, 512, 372, { ry: 14 })` equals Pith's numbers for its icon; the app icon's circle is 62.5% of the side on `longan-950`; the ICO header says one image of 32 with the PNG's length and offset 22; the manifest names 192 and 512 icons, `any` and `maskable`.
- [ ] Watch them fail, implement, watch them pass. Commit.

### Task 2: The card renderer moves into the package

**Files:** Create `packages/ui/src/lib/brand-card.ts` (the design site's `src/site/card.ts`, unchanged apart from its header). Delete `apps/design/src/site/card.ts`. Modify the design site's `og/[page].png.ts` and its tests' import, the package's `package.json` (export `./brand/card`, optional peers, dev dependencies).

- [ ] Hash every `dist/og/*.png` before. Move. Build. Hashes equal. Commit.

### Task 3: The command

**Files:** Create `packages/ui/scripts/brand.mjs`, `packages/ui/scripts/lib/brand-files.ts`, `packages/ui/tests/brand-files.test.ts`. Modify `package.json` (bin `bruhs-theme-brand`).

**Produces:** `brandFiles({ name, logos, card }, render): Promise<Map<string, Uint8Array | string>>`, where `render(svg, width)` is resvg's.

- [ ] Tests: the file list for a plain app, with `--logos` and with `--card`; `--check` passes on a fresh write, fails naming a changed file, and ignores a file it doesn't write; a missing resvg gives one line naming the package to install.
- [ ] Implement and pass. Commit.

### Task 4: The apps

**Files:** Each app's `public/` and head, and its `check` script: design, www, domains, ai, storage. The chat app's avatar and `public/bruhs/right.svg`. The landing page's `src/assets/bruh.svg`. The design site's `public/bruhs/*.svg`.

- [ ] A test per app where it has a test runner, that the head links the four files in the guide's order. Run each app's `check`. Commit per app.

### Task 5: Pith on the shared generator

**Files:** `apps/storage/scripts/brand.mjs`.

- [ ] Its `face()` becomes `bruhFeatures()`, its colors `brandColors`. `node scripts/brand.mjs --check` passes with no file rewritten. Commit.

### Task 6: The guide, the Logo page, the release

**Files:** `packages/ui/AGENTS.md` (section 20, renumber 20 and 21), `apps/design/src/site/pages.ts`, `apps/design/src/pages/bruhs.astro`, `packages/ui/CHANGELOG.md`, `packages/ui/package.json` (0.9.0), the programme doc's project 5 paragraph.

- [ ] Built-site test: `/bruhs` has the sections "Expressions and palettes", "Sizes", "Files for an app", "Rules", and the sizes are drawn by the generator. Pass. Run every app's `check`. Commit.
