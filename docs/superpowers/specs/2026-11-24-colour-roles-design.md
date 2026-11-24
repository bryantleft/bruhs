# Colour roles and light mode

**Status:** Approved by Bryant · **Updated:** 2026-11-24 · Project 1 of [Bruhs: a complete design system](2026-11-24-bruhs-complete-system-design.md)

Give the web theme the roles Swift already has, so one stylesheet renders dark, light and increased contrast. Move the theme's own component classes onto them. Replace the scripts that scrape the stylesheet with one generator.

A working prototype backs every value here. It passes 384 contrast checks across four appearances. See it in [dark and light](2026-11-24-bruhs-complete-system/roles-appearances.html) and with [increased contrast](2026-11-24-bruhs-complete-system/roles-contrast.html). Its role table is [roles-prototype.mjs](2026-11-24-bruhs-complete-system/roles-prototype.mjs).

## What changes, and for whom

| Who | What they see |
|---|---|
| A dark app that changes nothing | Only the [dark changes](#dark-changes) listed below. |
| Someone with Increase Contrast turned on | Stronger rings and text tiers in the theme's classes, in every app. Today the web theme ignores the setting. |
| An app that opts in | Light and follow-the-system, from the same classes. |
| Pith | Its disk map drops its hand-written roles and light overrides. It looks the same apart from the dark changes and one ring in light. `BruhsTokens.swift` gains roles. No Swift source changes. |
| Outside | `palette.ts` stays byte for byte the same. Its Python converter is deleted. |
| The site | Stays dark. It gains one page, Appearance, that shows every component class in all four appearances. Project 2 rebuilds the rest on roles. |

## Not in this project

- Moving the site's pages, or any app's own markup, onto role utilities. Project 2 does the site.
- Badge, select, checkbox, radio and toggle. They are recipes made of raw fruit utilities and stay dark-only until project 4 makes them classes.
- A lint rule against raw neutrals. It arrives with project 2, when the site becomes the first app to need it.
- A permanent visual regression suite.

## Choosing an appearance

Dark is the default and needs nothing.

| On `<html>`, or on any element for an island | Result |
|---|---|
| nothing, or `data-theme="dark"` | Dark |
| `data-theme="light"` | Light |
| `data-theme="system"` | Follows the system |
| `data-contrast="more"`, on `<html>` or beside `data-theme` | Increased contrast, for previews and manual switches |

Light is opt-in. Increased contrast is not: it follows the system setting (`prefers-contrast: more`) in every app, because the person turned it on to be able to read. Only the theme's own classes and document defaults respond. An app's own raw fruit utilities stay as they are until it moves to roles.

Each block sets `color-scheme`, so native controls and scroll bars follow.

## Roles

`src/lib/semantic.ts` stays the one place roles are defined. A value is a palette token, a token at an alpha, or, new here, a mix of two tokens in OKLab. Names in **bold** are new.

**Surfaces and text**

| Role | Utility | Dark | Light |
|---|---|---|---|
| `canvas` | `bg-canvas` | longan-950 | longan-50 |
| `surface` | `bg-surface` | longan-900 | longan-100 |
| **`surfaceCard`** | `bg-surface-card` | longan-800 | rambutan-50 |
| **`surfaceFloating`** | `bg-surface-floating` | 90% longan-800, 10% longan-700 | rambutan-50 |
| **`surfaceModal`** | `bg-surface-modal` | longan-800 | rambutan-50 |
| `well` | `bg-well` | longan-900 at 60% | longan-100 at 55% |
| **`scrim`** | `bg-scrim` | longan-950 at 70% | longan-950 at 40% |
| `text` | `text-fg` | rambutan-100 | longan-950 |
| `textSecondary` | `text-fg-secondary` | rambutan-400 | longan-800 |
| `textTertiary` | `text-fg-tertiary` | rambutan-500 | longan-700 |
| `hairline` | `border-hairline` | rambutan-100 at 10% | longan-950 at 10% |
| **`fill`** | `bg-fill` | rambutan-100 at 5% | longan-950 at 4% |
| **`fillHover`** | `bg-fill-hover` | rambutan-100 at 10% | longan-950 at 10% |

In light, every raised surface shares the lightest tone and is told apart by its ring, since nothing is lighter than the canvas. Pith's own light override already does this.

**Accent, danger and status**

| Role | Dark | Light |
|---|---|---|
| `accent` | persimmon-400 | persimmon-700 |
| `accentFill`, `onAccentFill` | persimmon-500, longan-950 | the same |
| `accentSoft`, `accentSoftText` | persimmon-500 at 16%, persimmon-200 | persimmon-500 at 14%, persimmon-800 |
| `selection`, `chartFill` | persimmon-500 at 24% and 16% | at 18% and 14% |
| **`dangerFill`**, **`onDangerFill`** | lychee-600, lychee-50 | the same |
| `dangerSoft`, `dangerSoftText` | lychee-500 at 16%, lychee-200 | lychee-500 at 12%, lychee-800 |
| `statusNormal`, `statusWarning`, `statusCritical` | pandan-400, durian-400, lychee-400 | pandan-700, durian-800, lychee-700 |
| `scrollbar`, `scrollbarHover` | longan-600, longan-500 | longan-600, longan-700 |

Existing increased-contrast variants are unchanged. One is added: `fillHover` goes to 20% in dark and 25% in light. 25% is what Pith's disk map uses for a highlighted row in light today. Utilities follow the role name in kebab case (`bg-accent-fill`, `text-on-accent-fill`), except text roles, which are `fg` because `text-text` reads badly.

**Internal roles.** Twelve more exist as variables for the component classes only, with no utility: `ring` (the ink rings are mixed from), `controlRaised` (the selected segment), hover and pressed states of the accent and danger fills, the scroll thumb on raised surfaces, the dither dot and the two meter colours. Swift gets every role.

**Ring strengths.** Rings stay percentages of `ring`: 5, 10, 15 and 20, multiplied by 2.5 for increased contrast. They are emitted beside the roles as `--ring-5`, `--ring-10`, `--ring-15` and `--ring-20`, not computed with `calc()` inside `color-mix()`. `--surface-ring` stays a percentage, because `apps/ai` overrides it in four places.

## Generated CSS

`src/styles/roles.css` is generated from `semantic.ts`, committed, and imported by `index.css`. It sits in the base layer so utilities and app CSS still win.

```css
@layer base {
  :root, [data-theme="dark"] { color-scheme: dark; --role-canvas: var(--color-longan-950); /* … */ }
  [data-theme="light"] { color-scheme: light; --role-canvas: var(--color-longan-50); /* … */ }
  [data-theme="system"] { color-scheme: light dark; }
  @media (prefers-color-scheme: light) { [data-theme="system"] { /* light */ } }
  @media (prefers-contrast: more) { /* overrides for the roles that have them */ }
  /* the same overrides for data-contrast="more" */
}
@theme inline { --color-canvas: var(--role-canvas); /* one per public role */ }
```

Variables keep the `--role-*` names Pith's disk map already uses, so its own block can simply go. `@theme inline` means an app that defines its own `--color-*` of the same name changes only its own utilities, never the component classes.

## Components on roles

Every colour in `components.css` and in the document defaults of `index.css` becomes a role. After this, neither file names a palette colour or `white`.

| Class | Becomes |
|---|---|
| Page | `canvas`, `text`, focus ring `accent`, scroll bars `scrollbar` |
| `btn-primary` | `accentFill`, `onAccentFill`; hover and pressed from the internal roles |
| `btn-soft`, `btn-soft-danger` | the soft fill and its text; ring from `accent` or `statusCritical` at 20% |
| `btn-outline`, `btn-ghost` | `text`; hover `fillHover` |
| `btn-danger` | `dangerFill`, `onDangerFill` |
| `input` | `fill`, ring 10%, `text`, placeholder `textTertiary`; invalid from `statusCritical` at 5% and 40% |
| `surface-panel`, `-card`, `-floating`, `-modal`, `-well` | the matching surface role; rings 5, 10, 15, 20, 5 |
| `dialog`, its backdrop | `surfaceModal`, `scrim` |
| `popover`, `tooltip` | `surfaceFloating`, ring 15%, `text` |
| `menu-item` | `text`; highlighted `fillHover` |
| `kbd`, `code-block`, `code-inline` | `surfaceCard`, `surface`, `fill`; `text` |
| `segmented` | `fill`, ring 10%; idle `textSecondary`; selected `controlRaised` |
| `dither-rule`, `braille-meter` | the dot and meter roles |
| `empty-state` text | `textSecondary` |

Raised surfaces (`surface-card`, `surface-floating`, `surface-modal`, `dialog`, `popover`, `tooltip`) point `--role-scrollbar` at the raised thumb for everything inside them.

## Dark changes

Approved in principle on 2026-11-24. These twelve are all of them. [Before](2026-11-24-bruhs-complete-system/roles-dark-before.png) and [after](2026-11-24-bruhs-complete-system/roles-dark-after.png) are the same markup against today's theme and the prototype.

**Fixes: today's value fails a contrast floor.**

| # | Where | Today | Becomes | Contrast |
|---|---|---|---|---|
| 1 | Menus, popovers, tooltips | longan-700 | 90% longan-800, 10% longan-700 | Secondary text 3.15 to 6.8, tertiary 2.44 to 5.3 |
| 2 | Scroll thumb on cards, menus, dialogs | longan-600 | longan-500, hover longan-400 | 2.93 to 4.19 on a card |
| 3 | Delete button, hovered | lychee-500 | 40% lychee-600, 60% lychee-500 | Label 4.12 to 4.76 |
| 4 | Primary button, pressed | persimmon-600 | halfway between persimmon-500 and 600 | Label 4.22 to 5.0 |

**Merges: near-identical values become one role.** None is easy to see.

| # | Where | Today | Becomes |
|---|---|---|---|
| 5 | Text of ghost buttons, menu rows, keys, code | rambutan-200 | rambutan-100 |
| 6 | Tooltip text, highlighted menu row, selected segment | rambutan-50 | rambutan-100 |
| 7 | Segmented control, idle text | rambutan-300 | rambutan-400 |
| 8 | Soft button fills | 15% | 16% |
| 9 | Invalid field's tint | lychee-500 at 5% | lychee-400 at 5% |
| 10 | Rings and neutral fills | white at 5 to 20% | rambutan-100 at the same strengths |
| 11 | Outline and ghost hover | solid longan-800 | a 10% overlay, so it also shows on a card |
| 12 | Storage web app's selected rows and hover card text | its own fallbacks | the roles |

**In light, one thing moves in Pith.** Its disk map's hover card and tooltips take the theme's floating ring, 15%, where Pith's own override used 10%. Highlighted rows keep their 10%, and 25% with increased contrast.

## The generator

One module reads the theme and one command writes every form of it.

- **Reading.** One parser for the `@theme` block: colours, radii, durations, easings. The palette stays in CSS, because Tailwind apps import that file directly with no build step.
- **Maths.** `oklch.ts` gains mixing two colours and painting an alpha colour over an opaque one.
- **Writing.** `bruhs-theme-tokens`, with `--check` on each target, in the pattern `bruhs-theme-swift` set.

| Target | File | Replaces |
|---|---|---|
| Role CSS | `packages/ui/src/styles/roles.css` | Pith's hand-written roles |
| Swift | `apps/storage/native/Sources/Pith/Theme/BruhsTokens.swift` | Nothing. `bruhs-theme-swift` keeps its path and flags, since `check:mac` calls it |
| Token file | `packages/ui/src/lib/tokens.json`, exported as `@bruhs/theme/tokens.json` | `apps/design/src/utils/theme-tokens.ts` scraping |
| Hex palette | `apps/outside/src/theme/palette.ts` | `apps/outside/scripts/sync-brand.py` |

The hex palette clips out-of-gamut channels exactly as the Python did, so the game's colours don't move. The test for it is that the committed file comes out unchanged. A mixed role reaches Swift as a literal Display P3 colour.

**The token file's shape.** It is the package's own shape, not the Design Tokens Community Group format, and is marked unstable until the package reaches 1.0. A standard-format file can be another target when a tool needs one.

| Key | Holds |
|---|---|
| `version` | The package version |
| `colors` | Each palette token: OKLCH as written, sRGB hex (chroma reduced to fit), Display P3 components |
| `roles` | Each role: its value per appearance as written in `semantic.ts`, its CSS variable, its utility name or none, and whether it is internal |
| `rings` | The four strengths and the increased-contrast multiplier |
| `radius`, `duration`, `ease` | Each token's value as written |

## Checks

- **Contrast.** `verify-tokens` checks, in all four appearances:
  - text, accent and status roles on every surface role;
  - `text` and `textSecondary` on `fillHover` and on `selection`, each over every surface;
  - `textTertiary` on `fill` over every surface;
  - each fill's label on the fill and on its hover and pressed states;
  - each soft text on its soft fill and hover, painted over every surface;
  - each scroll thumb on the surfaces it sits on;
  - `text` on `controlRaised`.

  Floors are 4.5 for text and 3 for marks and thumbs. That is 96 checks per appearance and 384 in all. Today's check covers `canvas` and `surface` only and skips anything with an alpha.

  An alpha colour is painted over its surface in gamma-encoded sRGB, as a browser does it. A mixed role mixes in OKLab, as `color-mix(in oklab)` does.

  Tertiary text is checked on resting surfaces and in fields, not on hovered or selected rows. On a selected row in dark it is 4.43 on a panel, 3.92 on a card and 3.69 on a menu. `AGENTS.md` gains the rule: on a row that can be hovered or selected, use secondary text at most.
- **Drift.** `check:theme` fails when `roles.css` or `tokens.json` differs from what the generator writes. Outside's `check` and Pith's `check:mac` do the same for their files.
- **No palette in components.** A check fails if `components.css` or the document defaults name a palette colour.
- **Unit tests.** `node --test` in the package for the parser, the maths and each target's output. The package has no tests today.
- **The bundle.** `bundle.css` safelists the role utilities and `verify-bundle` expects them.
- **Dark, once.** Before the change lands, screenshot every site page in dark. After, screenshot again and compare. Differences must be confined to the twelve changes above. This is a one-off, run locally with the installed Chrome.

## Consumers

| App | Work |
|---|---|
| Pith's disk map (`apps/storage/native-web`) | Set `data-theme="system"` in `index.html`. Delete the role block, the increased-contrast blocks and the light overrides for `.tooltip`, `.surface-floating` and `.menu-item` from `styles.css`. Drop the parts of `tests/map-colors.test.ts` that pinned that CSS to `semantic.ts`. Check it in light and dark in the app. |
| Pith, native | Regenerate `BruhsTokens.swift`. `check:pith` stays green. The disk map's hover card changes with fix 1, so it goes out in Pith's next release. |
| Storage web app | Replace `var(--role-x, fallback)` with the role. |
| Outside | `sync:brand` and `check` call the generator. Delete the Python script. |
| The site | `theme-tokens.ts` reads the token file. Add the Appearance page. |
| `apps/ai` | Its four `--surface-ring:10%` hovers become `var(--ring-10)`, so the hover still strengthens the ring with increased contrast. Its command bar picks up fix 1. |

## The Appearance page

A new page under Foundations in the current site. It shows every component class four times, in dark, light and both with increased contrast, each in its own `data-theme` island, followed by the role table with each role's values. It is the review surface for this project and the first user of islands. Project 2 moves it into the new shell.

## Approaches

| Question | Chosen | Instead of | Why |
|---|---|---|---|
| How a role holds two values | Generated blocks per appearance | `light-dark()` | `light-dark()` needs Safari 17.5. Pith's disk map runs on 17.0. |
| The new floating tone | A mix of two tokens | A new `longan-750`, or retuning `longan-700` | A new step breaks the 11-step scales and changes Outside's palette file. Retuning moves Outside's raised panels. |
| Scroll thumb fix | A second thumb for raised surfaces | One lighter thumb everywhere | Thumbs on canvas and panels pass today, so they stay as they are, Pith's native ones included. |
| Stronger rings for contrast | Strength variables | `calc()` inside `color-mix()` | Keeps the oldest engines on plain values. |
| Where the palette lives | CSS, read by one parser | A TypeScript or JSON source | Tailwind apps import the CSS directly today. |

## Done when

1. The Appearance page shows every component class in all four appearances with nothing unreadable, at widths from 320 to 1920.
2. `verify-tokens` runs the checks above and passes.
3. Dark screenshots of every site page differ from before only by the twelve changes.
4. Pith's disk map renders the same in light and dark with its own roles gone, apart from fix 1 and the light ring. `check:pith` is green.
5. Outside's `palette.ts` is unchanged and `sync-brand.py` is gone.
6. `AGENTS.md` documents roles and choosing an appearance, the package is 0.5.0 with a changelog entry, and every app's `check` is green.

## Left to the builder

File and module layout, the generator's flags, how role data and its contrast pairs are represented in `semantic.ts`, test structure, the screenshot script, and the Appearance page's layout.

## Calls made

| Call | Who |
|---|---|
| Fix dark where it fails a floor | Bryant |
| The twelve changes and their values, and Pith's light ring | Bryant, on Claude's proposal |
| Increased contrast follows the system in every app | Bryant, on Claude's proposal. It corrects the programme document, which called it opt-in |
| Tertiary text is not checked on hovered or selected rows | Claude |
| The token file's own shape, unstable until 1.0 | Claude |
| Light values for raised surfaces, fills, scrim and the danger fill | Bryant, on Claude's proposal |
| `data-theme` and `data-contrast` as the switches | Claude |
| `fg` for text utilities | Claude |
| The site stays dark until project 2 | Claude. It changes project 1's finish line in the programme document |
