# Bruhs: a complete design system

**Status:** Approved by Bryant · **Updated:** 2026-11-24

Make `@bruhs/theme` a complete design system and make its site, `apps/design`, the best place to look anything up in it. This document sets the whole direction. It is a programme of six projects, each designed, planned and shipped on its own. The first one starts when this is approved.

## Why

Bruhs has strong foundations: fruit colour scales, Monaspace type roles, fruit radii, motion tokens, the Bruh and its dither. It stops short wherever an app has needed more. Each gap below is one an app already worked around.

| Gap | Evidence |
|---|---|
| Light mode exists only for Swift | `src/lib/semantic.ts` feeds `scripts/swift-tokens.mjs`. The web theme pins `color-scheme: dark`. Pith's disk map declares ten roles by hand in `apps/storage/native-web/styles.css` and restyles `.tooltip`, `.surface-floating` and `.menu-item` for light. |
| Tokens have no pipeline | Four scripts regex values out of `index.css`: `src/lib/oklch.ts`, `scripts/swift-tokens.mjs`, `apps/outside/scripts/sync-brand.py` (Python, colour maths duplicated) and `apps/design/src/utils/theme-tokens.ts`. |
| Fonts are behind | The files are Monaspace 1.101, unchanged since June 2025. They have a slant axis the theme never declares, so italics are faked. Their stylistic sets are never set or documented. |
| No icons | The guide says "use Heroicons" and ships none. Only Pith's disk map follows it, with Heroicons Micro paths copied into `apps/storage/src/lib/kind-glyphs.ts`. The React apps use Lucide (15 icons between them), the site pastes paths in by hand, Pith's native views use SF Symbols. |
| Floating surfaces fail the system's own contrast floors | On `longan-700`, the tone of `surface-floating`, `.popover` and `.tooltip`, secondary text is 3.15:1 and tertiary 2.44:1 against a 4.5 floor. The accent, the critical colour and the scroll thumb miss their 3:1 too. The token check only tests canvas and panel, so it passes. |
| Thin component set | About a dozen classes. Badge, select, checkbox, radio and toggle are long utility recipes. No tabs, table, toast, alert, progress or skeleton. `apps/ai` uses sonner and cmdk instead. |
| No long text style | The site has 33 `.bruhs-md` rules of its own. `apps/ai` styles its own markdown blocks. |
| One keyframe | The only animation is the spinner. `apps/www` wrote its own fade. |
| Brand assets per app | Pith (`scripts/brand.mjs`) and Outside (`scripts/render-icon.ts`) each generate their own. |
| Native pieces trapped in Pith | `BruhsType`, `BruhsButtonStyle`, `BruhsBadge`, `BruhsSidePanel`, `BruhsScroller` and the skeletons live in `apps/storage/native/Sources/Pith/Theme/`. A second Mac app would copy them. |
| The site is hard to look things up in | No search, no heading links, no page contents, one copy format, fixed sample text, hand-synced examples, motion previews that only play on hover, no page descriptions or social cards. |

## Goals

1. **Every piece exists, is documented and is used.** Each gap above closes in the package, gets a page on the site, and the apps move onto it and delete their local copy.
2. **One source of truth.** Tokens and roles are defined once. Every other form (CSS, Swift, React Native, the site's tables) is generated and checked for drift.
3. **Works in every app without a framework.** Classes and native HTML, plus one small optional script.
4. **Nothing changes silently.** Dark stays the default and light is opt-in. Increased contrast follows the system setting for the people who turned it on. Dark itself changes only as a listed fix. See [Dark fixes](#dark-fixes).
5. **The site is the best place to look anything up.** Defined under [The site](#the-site).

## Not doing

- A React, or any framework, component library.
- Heavy widgets as shipped components: date picker, data grid, rich text editor. They stay recipes that name a headless library.
- Restyling Outside. It keeps its pixel fonts, sprites and square corners and shares only colours.
- Replacing native Mac controls. Pith's rule stands: native chrome, Bruhs content.
- A design tool library. The generated token file is the bridge if one is wanted later.

## What would make this a failure

- The catalogue grows and the apps keep their local copies.
- A dark app looks different in a way nobody listed and signed off.
- The site becomes a showpiece that is slower to look things up in.
- Docs drift from the package again.
- Bruhs starts to look like every other Tailwind site.
- A new piece breaks the system's own rules: shadows, default radii, raw values.

## Constraints

- **Consumers.** Eight web front ends: `design`, `www`, `domains`, `storage`, `ai` and `outside-site` here, plus `bruhs-site` (Astro) and `bruhs-web` (Leptos) in the bruhs-ai repo, which vendors a copy of `dist/bruhs.css`. Pith natively in Swift. Outside in React Native.
- **Browser floor.** Core styling must work on Tailwind v4's own floor: Safari 16.4, Chrome 111, Firefox 128. Pith's disk map runs in the system web view of macOS 14.0, which is Safari 17.0. Newer CSS (anchor positioning, `light-dark()`, `@starting-style`) may only add polish and must fail soft.
- **The compiled bundle keeps working.** `dist/bruhs.css` is used from a CDN path and as a vendored file.
- **Main deploys.** Pushes to main deploy the sites and the production API, so each project lands as small commits with every affected app's `check` green.
- **Pith is shipped.** Its Swift token check, native lint and UI audit run in CI and must stay green. Projects 1, 3, 5 and 6 each touch it. Any change to how Pith looks goes out in a Pith release.
- **The system's own rules hold**, including the writing rules in `AGENTS.md` section 17. `AGENTS.md` stays the canonical guide.

## Approach

How components get their behaviour shapes everything else.

| | A. CSS and native HTML | B. React components | C. Web components |
|---|---|---|---|
| Ships | Classes, plus one optional script for what HTML can't do | A React package on a headless library | Custom elements |
| Works in | Every app | The three React apps | Every app, with hydration quirks |
| Covers | Dialogs, menus, tooltips, tabs, accordions, toasts | Everything | The same as A |
| Cost | The heaviest widgets stay recipes | Undoes the 3 November removal of React; two layers to keep in step | A heavier runtime for no extra reach |

**Chosen: A.** Only three of the eight web front ends are React, and the guide already says to prefer native elements. C is only a way to package A's script.

## Decisions so far

| Decision | Choice | Who |
|---|---|---|
| Scope | Close every gap in the table | Bryant |
| Site | The best UI and UX it can be | Bryant |
| Behaviour | Approach A | Claude, proposed |
| Appearance | Dark default, light opt-in, increased contrast follows the system | Claude, proposed |
| Dark fixes | Fix what fails the contrast floors, as listed changes | Bryant, on Claude's recommendation |
| Icon set | Phosphor: bold at 16px, regular at 20 and 24, fill for selected states | Bryant, on Claude's recommendation |
| Own icons | Yes, a core set. See project 3 | Bryant raised it; scope proposed by Claude |
| Site direction | Reference layout, specimen bands on foundation pages, console keys throughout | Bryant, on Claude's recommendation |
| Order | As listed under Projects | Claude, proposed |

## Dark fixes

Two goals collide. Dark apps should not change, and the token check should cover every surface. Today's floating tone fails that check, so one has to give.

| | Fix dark | Freeze dark |
|---|---|---|
| What happens | The floating tone moves to a darker step that continues the ladder from card. Menus and tooltips shift in every dark app, Pith's hover card included. | Dark stays pixel for pixel. The check carries permanent exemptions for menus and tooltips. |
| Cost | A visible change in shipped apps and a Pith release | A system whose own check excuses its menus |

**Chosen: fix.** Dark changes only where today's value fails a contrast floor, or where two near-identical values merge into one role. Each change is listed with before and after pictures and signed off in [project 1's design](2026-11-24-colour-roles-design.md). The ladder has room: `longan-800` is at lightness 0.265 and `longan-700` jumps to 0.477.

## The site

"Best UI and UX" means these five things are true.

1. **Find anything in one keystroke.** Search covers pages, headings, tokens, classes and icons. Every heading has a link. Every page lists its contents.
2. **Copy anything in the format you need.** A colour copies as a class, CSS variable, OKLCH, hex or Swift.
3. **Try everything live.** Each component with its states and themes, a type tester with your own text, easing curves you can scrub, an icon browser.
4. **Examples can't drift.** The code shown is generated from the demo itself.
5. **Works by touch, keyboard and screen reader.** Static pages, with script only where a tool needs it.

**Direction.** Three mockups were compared on 2026-11-24. They are kept beside this document, built with the real theme: [A, Reference](2026-11-24-bruhs-complete-system/site-a-reference.html), [B, Specimen](2026-11-24-bruhs-complete-system/site-b-specimen.html), [C, Console](2026-11-24-bruhs-complete-system/site-c-console.html). The four icon sets compared are in [icon-sets.html](2026-11-24-bruhs-complete-system/icon-sets.html).

| Part | Taken from | Why |
|---|---|---|
| Layout: sidebar, page, contents | Reference | Most visits are lookups, and this scans fastest across 30 or more pages. |
| Full-width scale bands and large Krypton titles | Specimen | They show a scale better than a thin strip. Foundation pages only, where the content is visual. Component pages stay quiet. |
| Type to filter, arrow to a row, Enter to copy, visible key hints | Console | It costs nothing on screen and makes lookup fastest with hands on the keys. |

The merged page has its own mockup: [site-merged.html](2026-11-24-bruhs-complete-system/site-merged.html).

## Projects

Each project gets a short design of its own, then a plan, then the build. A project is done when its piece is in the package, has its page on the site and its section in `AGENTS.md`, is covered by the lint or token checks, has a changelog entry and version bump, and the apps that need it use it.

### 1. Colour roles and light mode

- Extend the roles in `semantic.ts` to cover what components need: raised surfaces, ring strengths, accent and danger states, fields, scrim.
- Generate the roles as CSS variables for dark, light and increased contrast, with role utilities for Tailwind. Variables keep the `--role-*` names Pith already uses.
- Move the existing component classes and document defaults (page colours, focus ring, scroll bars) onto roles.
- One generator in the package writes the role CSS, the Swift file and a token file for other tools. It replaces Outside's Python converter and the site's regex. Pith's hand-written role block and light overrides are deleted.
- The token check grows to cover every text and mark role on every surface it sits on, soft fills included.

Done when a new Appearance page on the site shows every component class in light, dark and increased contrast with nothing unreadable, dark screenshots of the rest of the site match the ones taken before apart from the listed fixes, Pith's disk map looks the same apart from them with its own role block gone, and Outside's generated palette is byte for byte the same. The site's other pages stay dark until project 2 rebuilds them on roles.

Designed in [Colour roles and light mode](2026-11-24-colour-roles-design.md).

Built on 2026-11-24 as `@bruhs/theme` 0.5.0. A review of the whole change left four things, all built the same day: forced colours, light on paper for a page that follows the system, `data-contrast="standard"` to turn increased contrast off, and the token commands running from an installed package. The theme switch in project 2 can offer contrast as well as appearance.

### 2. The site's new shell

The layout, search, page contents and heading links, the shared copy-format control, the keyboard layer, the theme switch, examples generated from their demos, specimen bands on foundation pages, a phone layout, page descriptions and social cards, a changelog page, and plain text per page for agents. All current pages move into it and onto role utilities, with a lint rule that flags raw neutrals in an app that supports light.

Done when the five statements under The site hold on every page, and a pass at widths from 320 to 1920, with touch and on throttled 3G finds nothing broken.

Its design settles: the merged page (with a mockup), how search is indexed, the key map.

Designed in [The site's new shell](2026-11-25-site-shell-design.md), approved on 2026-11-25.

Built on 2026-11-25, with the package at 0.6.0. Its pass covered seven widths in dark and light, touch at four device sizes, the keyboard, script off, a second page, a slow connection, forced colours and large text, and left twenty-two fixes. A review of the whole branch then found twelve more defects, most of them in the scripts, which nothing in `check` ran; all were fixed the same day, and `check` now drives the built site in a headless browser (`apps/design/tests/browser`).

Left over:

- The phone's bar is the dock, Claude's pick of three. Asked again on 2026-11-26, Bryant answered "Do what's best", read as keeping it. It changed in the pass: under 390px its two pickers drop their pictures and keep their words.
- 0.5.0 and 0.6.0 are not on npm yet, and `apps/ai` refreshes its vendored theme from the published package.
- At 200% text on a phone, 4 of 27 pages scroll sideways at 390px and 15 at 320px. Every page fits at 150%.
- Text may wrap again once when Monaspace arrives, until project 3 gives the fallback matching metrics.
- A specimen of a component is shown at the size it ships, which for a button is under 44px on touch, until project 4 sizes the components for a finger.
- The guide's own recipes size a checkbox and a toggle by the window's width, not by the pointer. The site stopped doing that in the pass; project 4 moves the recipes when they become classes.
- The rows and shades an arrow key moves through carry no grid role, where the design says a screen reader announces one. Adding the roles needs testing with VoiceOver and NVDA.
- There is no 404 page: the host's own shows.
- Small things the review found and this project left: the dock does not hand focus back after a format is chosen; the sheet has no backdrop in Safari before 17.4 and no edge in forced colours; the site has no print rules; the linter's messages still say "colour" and the README's Lint section does not mention `--light`.

### 3. Fonts and icons

- **Fonts.** Upgrade Monaspace to the current release, checking metrics in every app. Give the fallback font matching metrics, so text stops rewrapping when Monaspace arrives. Pith picks the new files up on its next build and finds them by family name, so its font smoke test is part of this. Declare the slant axis so italics are real. Add utilities for the stylistic sets. Add a long-text style that replaces the site's and `apps/ai`'s own.
- **Icons.** Ship Phosphor as classes, so plain HTML gets icons, and as path data, since Pith's disk map draws its file-kind glyphs on a canvas. Move the apps off Lucide, the site off pasted paths and the disk map off its copied Heroicons, updating Pith's third-party notices. Give the Mac a table from each core icon to its SF Symbol.
- **Own icons.** Draw a Bruhs core set: the icons the apps actually use, about 30, fitted to the 16px grid. Each replaces Phosphor's icon of the same name once it holds up beside it, with no change in the apps. Draw the icons no library has: the Bruh's expressions and the nine fruits. It starts with a trial sheet of twelve. If they don't beat Phosphor next to Monaspace, the own set stops at the Bruh and the fruits.

Its design settles: how icons are delivered (mask classes or a sprite), the drawing rules, the core list.

Designed on 2026-11-25 in [Fonts and icons](2026-11-25-fonts-and-icons-design.md), approved the same day. Measuring changed three things said above. Monaspace is not swapped for the current release: today's files stay and the new ones are added only for the characters they lack, since a whole swap costs four times the bytes and moves every label 1px. The slant is set on the elements that ask for italics, not declared on the font, since Safari ignores a declared slant and Chrome doubles it. The core list is 47 icons, everything the apps use, not about 30.

Built on 2026-11-25 and 2026-11-26 as three plans, each reviewed by a fresh reviewer and fixed: [type](../plans/2026-11-25-type.md), [icons from Phosphor](../plans/2026-11-25-icons.md) and [Bruhs' own drawings](../plans/2026-11-25-own-icons.md). The package is 0.7.0, not published. All 47 core icons are Bruhs' own at 16, 20 and 24, with none left to Phosphor, and the seven faces and nine fruits are classes too. The design's last section lists what each build changed after sign-off.

Left over: nothing on the [final icon sheet](2026-11-25-fonts-and-icons/final-icons.html). Asked which icons to turn down, Bryant answered "Do what's best" on 2026-11-26, read as none: all 63 stay. Pith's Swift build, its smoke test and the scanner's tests were not run, since the scanner held uncommitted work. The minors each review deferred are in the three plans' reports: the largest are that an icon imported for a canvas brings all three sizes with it, and that an arrow's head paints its two arms differently on a standard screen.

### 4. Motion and components

- **Motion.** Named enter and exit animations as utilities, used by the components.
- **Recipes become classes.** Badge, select, checkbox, radio, toggle, form field, link.
- **New.** Tabs, table, toast, alert, progress, skeleton, breadcrumb, disclosure, command palette (grown from the site's search).
- **The optional script.** Toast queue, arrow keys in tabs and menus, palette filtering. Everything stays usable without it where HTML allows.

Each component ships with its states, all three appearances, keyboard and screen reader behaviour, reduced motion and a playground. Whether `apps/ai` drops sonner and cmdk is decided here, once the replacements exist.

Its design settles: the final list and each component's markup.

Designed on 2026-11-26 in [Motion and components](2026-11-26-motion-and-components-design.md), approved the same day. Bryant's answer was "Do what's best", read as the pick on all three looks: a line under the chosen tab, a tinted alert, and a caret in a breadcrumb.

Built on 2026-11-26 and 2026-11-27 as three plans: [motion, tones and the recipe classes](../plans/2026-11-26-motion-tones-classes.md), [the components and the script](../plans/2026-11-26-components-and-script.md) and [the site and the apps](../plans/2026-11-26-site-and-apps.md). The first two were each reviewed by a fresh reviewer and fixed. The package is 0.8.0, not published. It has eight named animations, tones, the seven recipes as classes, nine new components, a sheet, and `@bruhs/theme/script`, 5.2 KB compressed of the 6 KB it is held to. On the site every demo can be changed and prints the code on the screen, and search runs on the theme's palette. `apps/ai` dropped `sonner` and `cmdk`. Every change to what already ships is [pictured](2026-11-26-motion-and-components/shifts/index.html), before and after, but for two that are motion and had no before: the marks that slide and the landing page's fade, shown as moments held still. The design's last section lists what each build changed after sign-off.

Two of project 2's left-overs are closed: a component is sized for a finger by the theme, and the checkbox and the toggle are sized by the pointer.

Left over:

- 0.5.0 to 0.8.0 are not on npm.
- Nothing was heard with a screen reader: toasts, the tabs, the palette, or the names the site gives its keys. Nothing was tried in a browser at the floor of what the theme supports, or in Safari itself, only in the system's WebKit off screen.
- Pith's Swift build, its UI audit and the scanner's tests were not run, since the scanner held uncommitted work. Its disk map was pictured in Chrome and in the system's WebKit, and matches.
- An app on `index.css` carries every component class, used or not. Pith's stylesheet is 135 KB where it was 100 KB, 4.6 KB more compressed. The compiled `dist/bruhs.css` is 51 KB larger at 5.1 MB, 9 KB more compressed.
- The site's bar of keys and the search's line of keys still draw an arrow as a bare sign. Two folds on the site are its own `details`, not the `disclosure` class.
- The minors each review deferred are in the three plans' reports.

### 5. Brand assets

One generator for favicons, app icons and social cards from the Bruh's geometry and the tokens, shared by the sites and Pith. Pith's lemon-slice art stays Pith's: `scripts/brand.mjs` builds on the shared generator and stays under `check:mac`. Outside's icon comes from its pixel sprite and stays its own. A page of logo rules.

Its design settles: which outputs each app needs.

**Built** on 2026-11-27 as package 0.9.0, from [its design](2026-11-27-brand-assets-design.md) and [plan](../plans/2026-11-27-brand-assets.md). `@bruhs/theme/brand` draws the Bruh in two cuts, an app icon, a manifest and an ICO. `@bruhs/theme/brand/card` is the card renderer, moved from the site. `bruhs-theme-brand` writes and checks the files of the design site, the landing page, the domains, chat and storage apps, each from its `brand` script and in its `check`. Pith's icon script draws its face with the shared generator, to the same bytes. The Logo page carries the guide's new section 20. Outside keeps its own.

### 6. Mac and mobile

- **Mac.** A Swift package holding the generated tokens and the reusable pieces now inside Pith, with Pith as its first user. Nothing specific to Pith moves. The native lint becomes shared.
- **Mobile.** A documented token module for React Native. Outside keeps its pixel look.

Its design settles: where the Swift package lives and how Pith links it.

**Built** on 2026-11-27 as package 0.10.0, from [its design](2026-11-27-mac-and-mobile-design.md) and [plan](../plans/2026-11-27-mac-and-mobile.md). `packages/swift` is `BruhsTheme`, with the tokens and the pieces that were Pith's; Pith depends on it by path and re-exports it. `bruhs-theme-lint-native` holds the theme's native rules, which Pith's lint now runs with its own. `bruhs-theme-tokens react-native` writes one module of tokens for a React Native app. Section 18 of the guide is Native apps. Outside keeps its palette module and its pixel look.

## Risks

| Risk | Held by |
|---|---|
| A dark app shifts beyond the listed fixes | Screenshots of every site page before and after project 1 |
| Pith breaks | Its CI gates run in each of the four projects that touch it |
| New font metrics move layouts | A check of every app in project 3 before the fonts land |
| Own icons come out worse than Phosphor | The trial sheet and the one-by-one replacement rule |
| The programme sprawls | One project at a time, each shipped before the next is designed |

## Left open

- **bruhs-ai's vendored `bruhs.css`** needs refreshing by hand after each release. That repo is outside this one.
- **How releases reach npm** stays as it is today.
