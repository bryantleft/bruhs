# Brand assets

**Status:** Built on Bryant's "complete project 5" (2026-11-27). There was no round of questions: every choice below is Claude's, marked so, and open to a no. **Programme:** project 5 of [the complete system](2026-11-24-bruhs-complete-system-design.md).

## Why

The programme's gap: brand assets are made per app. Five web apps each hold a hand-copied `favicon.svg`, and nothing checks them against the tokens. They have already drifted. Their eyes are `#2e2e29` and their mouth `#fc4141`, where the tokens say `bruh-eye` (`#0a0a0a`) and `bruh-mouth` (`#ec6055`). At 16px the features are 10 units tall on a face 600 across: a quarter of a pixel, so a tab shows a plain yellow dot. The chat app's 20px avatar has eyes 5 units tall. No app has an icon for a phone's home screen. Only the design site has cards for shared links, and its card renderer says it waits for this project to take it over.

Pith already does it right: `apps/storage/scripts/brand.mjs` draws its icon from the tokens and the shared geometry, and `check:mac` fails when the files drift. This project gives every app the same thing.

## Goals

1. One generator, in `@bruhs/theme`, draws every app's favicons, home-screen icons, manifest, logo files and card from `bruhGeometry` and the tokens.
2. Each app's files are written by it and checked by it, so they can't drift again.
3. The Bruh reads at the sizes it is drawn at: a small cut for 64px and under.
4. A page of logo rules on the design site, from a new section of the guide.

## Not doing

- Outside's icon. It comes from its pixel sprite (`apps/outside/scripts/render-icon.ts`) and stays its own, as the programme says.
- Pith's art. Its lemon slice stays Pith's. Its script takes the Bruh's features from the shared generator and writes the same bytes as before, so no Pith release follows.
- Cards for the domains, chat and storage apps: none has an address of its own yet, and a card needs one. The command writes a card for any app that asks.
- A favicon per app. Every app keeps the Classic Bruh, so the brand stays one face. (Claude's call; a palette per app is one option away if wanted.)

## Approaches

| | A. A command that writes committed files | B. Each app draws its files at build time | C. Files in the package, copied in |
|---|---|---|---|
| How | `bruhs-theme-brand public` writes the set; `--check` in each app's `check` fails on drift | An endpoint per file in each app, as the design site's cards are | The package ships the PNGs; a copy step puts them in `public` |
| Works in | Every framework: the output is plain files in `public` | Astro easily; TanStack Start and React Router each need their own wiring | Every app |
| Cost | PNGs in git (about 30KB an app) | Five integrations to keep, and a PNG renderer in every app's build | Every app gets the same files, so no card of its own; the npm tarball grows |

**Chosen: A** (Claude's call). It is Pith's pattern, already proven under CI, and it asks nothing of an app's framework. The design site keeps drawing its per-page cards at build time, with the renderer moved into the package.

## Design

### The generator

`@bruhs/theme/brand` is plain data and string building, with no dependencies:

- `brandColors`: `bruh-base`, `bruh-eye` and `bruh-mouth` as hex, read from `tokens.json`.
- `bruhFeatures(cx, cy, radius, { variant, cut | ry })`: the eyes and mouth as ellipses at any centre and size. Pith's script calls it with its own feature height.
- `bruhSvg({ variant, cut, colors })`: the Bruh as an SVG document.
- `appIconSvg(size)`: the Bruh on a `longan-950` square, 62.5% of its width, which keeps it inside a maskable icon's safe circle (80%).
- `webManifest({ name, shortName })` and `icoOf(pngs)`, a PNG-in-ICO container.

`@bruhs/theme/brand/card` holds the card renderer moved from the design site, unchanged. It needs `satori` and `@resvg/resvg-js`, which the package names as optional peers.

**Two cuts.** The large cut is the logo as drawn: eyes and mouth 10 units tall. The small cut, for 64px and under, makes them 20 tall and the eyes 44 wide where they were 40. Rendered at 16, 20, 32 and 64, 20 is the height at which the eyes still show at 16px and stay slits; 27 and up read as round eyes and lose the Bruh's deadpan (Claude's call).

### The command

`bruhs-theme-brand <dir> [--name "Domains"] [--logos] [--card "Line"] [--check]` writes into `<dir>`, which is the app's `public`:

| File | What | Who |
|---|---|---|
| `favicon.svg` | Small cut, transparent | Every app |
| `favicon.ico` | 32px, small cut, for browsers and readers without SVG icons | Every app |
| `apple-touch-icon.png` | 180px app icon, opaque | Every app |
| `icon-192.png`, `icon-512.png` | App icons for the manifest, `any` and `maskable` | Every app |
| `manifest.webmanifest` | Name, icons, `longan-950` theme and background | Every app |
| `bruhs/{left,original,right}.svg` | Large cut, for downloads and anything over 64px | `--logos`: design, www |
| `bruhs/{left,original,right}-small.svg` | Small cut | `--logos`: design, www, ai |
| `card.png` | 1200 by 630 card: the Bruh, the name and the line | `--card`: www |

Each app's `check` runs it with `--check`, which fails naming the files that differ and the command that rewrites them. The head of each app gets the four lines the guide gives.

| App | Name | `--logos` | `--card` |
|---|---|---|---|
| design | Bruhs design system, short name Bruhs | yes | no: per-page cards stay |
| www | Bruhs | yes | yes, at `https://bruhs.dev` |
| domains | Domains | no | no |
| ai | Bruhs, as its title says | yes (its avatar takes `right-small.svg`) | no |
| storage | Storage, as its title says | no | no |

The chat app's `public/bruhs/right.svg` is replaced by `right-small.svg` at 20px. The landing page's `src/assets/bruh.svg` becomes `/bruhs/original.svg`.

### The guide and the Logo page

A new section, "20. Brand assets", sits after Dither; the script and "When in doubt" move to 21 and 22. Parts: Pieces, Files for an app, Rules. The Logo page (`/bruhs`) keeps its showcase and gains a section of sizes, drawn by the generator at 16, 32, 64 and 180, then renders the guide's two parts.

The rules (Claude's call, from common logo practice and the Bruh's own shape): clear space of a quarter of its diameter; nothing under 16px; the small cut at 64px and under; only the eight palettes on the page; never stretched, turned, outlined, shadowed or cropped; on a busy picture, set on a `longan-950` square as the app icon is.

### Shifts in what already ships

Each app's favicon:
- takes the token colors, so the eyes go from `#2e2e29` to `#0a0a0a` and the mouth from `#fc4141` to `#ec6055`;
- takes the small cut, so the face shows in a tab.

The chat app's avatar takes the small cut. The Logo page's downloads and the landing page's Bruh take the token colors. The design site's cards stay the same to the byte, apart from the Logo page's, whose line now names the files.

## Changed in the build

- The design site's own header Bruh, drawn at 24 and 32px, takes the small cut too. It wasn't in the list above.
- The landing page's 60px Bruh is `original-small.svg`, since 60 is under 64.
- `bruhs-theme-brand --check` compares a PNG by a stamp of the SVG it was drawn from, not byte for byte: resvg may round a pixel differently on an Intel runner than on this Mac. So checking needs no renderer.
- A guide test read `icon-192.png` as an icon class. It now skips file names.

## Done when

The package is 0.9.0 with a changelog entry. Every app's `check` runs `bruhs-theme-brand --check`. Pith's `brand.mjs --check` passes unchanged. The Logo page renders the guide's section.

## Left to the builder

File layout inside the package, test names, and how `--check` reports.

## After review

A fresh reviewer read the whole range on 2026-11-27 and said "with fixes".

**Fixed.** The card's check hashed satori's output, so it needed satori and might not match on a Linux runner, which made the guide's "Checking needs nothing" untrue. A card is now stamped with a hash of what it is drawn from: its words, its colors, its fonts' hashes and a layout version, `CARD_LAYOUT`, to raise when the card's layout changes. Test: "checks a card with neither satori nor resvg to hand, and fails one whose line changed", RED then GREEN.

**Rulings on what the reviewer declined to judge.** Each stands, with what it costs if wrong.
- Linux: the mouse flag, the Mac platform in the key sign test and the brand checks are proved by CI on the test branch before main moves. Cost: none past a red run.
- The landing page's address is taken to be `https://bruhs.dev`, which the chat app already links as home. Cost if wrong: its shared links show no card.
- No screen reader was run over the grids. Their structure is valid ARIA and Chrome computes it. Cost: a reader may announce more than it needs to.
- The small cut, the 62.5% icon, `longan-950` as the manifest's theme color and the logo rules are Claude's calls, listed above.
- Arriving at the 404 page through the site's router is read, not exercised. Cost: a stale suggestion until the page reloads.
- Guide sections 20 and 21 were renumbered. A note outside this repo that cites them by number, such as in bruhs-ai, goes stale.
- Windows line endings were not considered: text files are compared byte for byte.

**Deferred minors.**
- A swap of two letters counts as two changes, not one, so `/fomrs` and `/roels` find nothing and offer the overview.
- An empty or cut-short PNG or ICO makes `--check` throw instead of naming the file.
- A flag with no value takes the next flag as its value: `--name --check`.
- The stamp covers the SVG only, so a change of the ICO's width or of the renderer goes unnoticed.
- Each grid's name repeats its heading's "Link to" label, as the section landmark already did.
- The manifest has no `display` or `start_url`, so no app offers to install. None is meant to.

