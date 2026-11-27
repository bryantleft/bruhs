# Bruhs design system guide

Use Bruhs to build interfaces with warm dark surfaces and Monaspace type. Colors use OKLCH and names drawn from fruit. Background tones and inset rings show depth.

Bruhs works anywhere Tailwind CSS v4 runs. A compiled CSS bundle also works in plain HTML.

Use the tokens and classes in this guide. Keep custom values within the documented scales.

This guide is also a site at [design.bruhs.dev](https://design.bruhs.dev). Each page there is plain text at its address plus `.md`, for when you need one topic. The first page's is `/index.md`.

---

## 1. Adoption

### Option A: Tailwind v4 (preferred)

```css
/* your-app.css */
@import "tailwindcss";
@import "@bruhs/theme/styles/index.css";
```

Serve the fonts at `/fonts/`, where the theme loads them from. Run `bruhs-theme-fonts` before your dev server and your build. It copies `@bruhs/theme/fonts/` into `public/fonts/`, with its `extended` folder. See Characters in section 5.

The import sets the page colors and Monaspace Neon as the default font. It also sets the `font-mono` family and persimmon focus ring. See section 12 for document defaults.

Leave Tailwind's `prefix()` off. The roles read the palette as `--color-*`, which a prefix renames.

### Tokens without the components

A site with a look of its own imports `base.css` in place of `index.css`.

```css
@import "tailwindcss";
@import "@bruhs/theme/styles/base.css";
```

It gets the colors, the roles, the type, the utilities and the icons, and none of the classes in section 10. `index.css` is `base.css` and then those classes.

### Keep it in the vocabulary

Add `bruhs-theme-lint` to your `check` script. It checks the rules in section 14 and rejects raw values that bypass the tokens.

```json
"check": "tsc && bruhs-theme-lint src"
```

Use `--skip type,weight` when a project deliberately uses different type rules. Mark a local exception with a `bruhs-theme-ignore` comment on that line or the line above. Explain why it is needed.

In an app that supports light, add `--light`. It adds the `neutral` rule, which sends raw `longan`, `rambutan` and `white` to a role, since a raw neutral is one tone in every appearance and so is wrong in one of them. Use `--ignore` with part of a path to leave out files that are dark on purpose.

### Option B: Compiled CSS

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@bruhs/theme/dist/bruhs.css">
```

Add this stylesheet to any HTML document. The CDN serves the compiled utilities and fonts.

### Option C: Host the files

Download `dist/bruhs.css` and the `dist/fonts/` directory from the package, with its `extended` folder. Serve both from your own host, the fonts beside the stylesheet.

---

## 2. Core philosophy

Set all text in Monaspace. Each text role uses a specific family.

Use `longan` for the warm dark canvas. Keep gray and pure black out of the neutral palette.

Show depth with background tones and `inset-ring`. Bruhs omits `shadow-xs` through `shadow-2xl`.

Dark is the default. The same classes render in light and with increased contrast. See Appearance in section 3.

Reserve persimmon for primary actions and focus. Use it sparingly to draw attention.

---

## 3. Color vocabulary

The palette has seven accent scales and two neutral scales, plus mascot colors. Each scale has 11 OKLCH shades from `50` to `950`. Use token names for colors.

| Token | Role | Tint |
|-------|------|------|
| `lychee` | Errors, destructive actions, critical alerts | Red |
| `persimmon` | Primary actions, brand, focus, bloom | Orange |
| `durian` | Warnings, attention highlights | Yellow |
| `pandan` | Success, live indicators, positive states | Green |
| `blueberry` | Informational, links, selection | Blue |
| `mangosteen` | Decorative, secondary accents | Purple |
| `dragonfruit` | Decorative, tertiary accents | Pink |
| `rambutan` | Foreground text, UI surfaces | Warm gray |
| `longan` | Background canvas, panels, cards | Warm dark brown |
| `bruh-{base,eye,mouth}` | Mascot branding only | Custom |

### Utilities

Use these names with any Tailwind color utility.

| Purpose | Examples |
|---------|----------|
| Background and text | `bg-persimmon-500`, `text-rambutan-100` |
| Borders and focus | `border-pandan-400`, `ring-persimmon-500`, `outline-persimmon-400` |
| Inset rings | `inset-ring-white/10` |
| Icons | `fill-lychee-400`, `stroke-durian-300` |
| Decoration and accents | `decoration-blueberry-500`, `divide-rambutan-100/10`, `accent-persimmon-500` |

Use opacity for softer tints, as in `bg-persimmon-500/15`. Keep the existing shades.

### Roles

A role says what a color is for. It holds a value for each appearance, so one class renders in dark, light and increased contrast. Add a role's name to any color utility.

```html
<div class="bg-canvas text-fg">
  <p class="text-fg-secondary">Checked a minute ago</p>
  <hr class="border-hairline" />
</div>
```

| Role | Dark | Light | Use for |
|------|------|-------|---------|
| `canvas` | `longan-950` | `longan-50` | The page |
| `surface` | `longan-900` | `longan-100` | Panels, sidebars, code blocks |
| `surface-card` | `longan-800` | `rambutan-50` | Cards |
| `surface-floating` | Between `longan-800` and `longan-700` | `rambutan-50` | Menus, popovers, tooltips |
| `surface-modal` | `longan-800` | `rambutan-50` | Dialogs |
| `well` | `longan-900` at 60% | `longan-100` at 55% | Recessed areas |
| `scrim` | `longan-950` at 70% | `longan-950` at 40% | Behind a dialog |
| `fg` | `rambutan-100` | `longan-950` | Text |
| `fg-secondary` | `rambutan-400` | `longan-800` | Supporting text |
| `fg-tertiary` | `rambutan-500` | `longan-700` | Captions and placeholders |
| `hairline` | `rambutan-100` at 10% | `longan-950` at 10% | Dividers and borders |
| `fill` | `rambutan-100` at 5% | `longan-950` at 4% | Fields, tracks, inline code |
| `fill-hover` | `rambutan-100` at 10% | `longan-950` at 10% | Hovered and highlighted rows |
| `accent` | `persimmon-400` | `persimmon-700` | Focus, links, marks |
| `accent-fill`, `on-accent-fill` | `persimmon-500`, `longan-950` | The same | Primary controls and their labels |
| `accent-soft`, `accent-soft-text` | `persimmon-500` at 16%, `persimmon-200` | `persimmon-500` at 14%, `persimmon-800` | Soft fills and their text |
| `selection` | `persimmon-500` at 24% | `persimmon-500` at 18% | Selected rows and ranges |
| `chart-fill` | `persimmon-500` at 16% | `persimmon-500` at 14% | The area under a chart line |
| `danger-fill`, `on-danger-fill` | `lychee-600`, `lychee-50` | The same | Destructive controls and their labels |
| `danger-soft`, `danger-soft-text` | `lychee-500` at 16%, `lychee-200` | `lychee-500` at 12%, `lychee-800` | Soft destructive fills and their text |
| `status-normal`, `status-warning`, `status-critical` | `pandan-400`, `durian-400`, `lychee-400` | `pandan-700`, `durian-800`, `lychee-700` | Status, beside a symbol or words |
| `scrollbar`, `scrollbar-hover` | `longan-600`, `longan-500` | `longan-600`, `longan-700` | Scroll thumbs |

Use role utilities in any app that supports light. Raw longan and rambutan utilities and white rings are dark-only. Fruit accents stay for data and decoration.

Roles are defined in `src/lib/semantic.ts`. `bruhs-theme-tokens` writes them as CSS variables named `--role-*`, as Swift and as JSON. The component classes in section 10 use them already.

### Tones

A tone is a fruit as four colors, each with a value for every appearance. A class sets them, and a component that takes a tone reads them: `badge` and `link`.

| Variable | What it is |
|----------|------------|
| `--tone-soft` | A soft fill, see-through, so it sits on any surface |
| `--tone-soft-text` | Text on that fill |
| `--tone-ink` | Marks, links and outlines on a plain surface |
| `--tone-ring` | The ink at a ring's strength, for the edge of the fill |

The classes are `tone-lychee`, `tone-persimmon`, `tone-durian`, `tone-pandan`, `tone-blueberry`, `tone-mangosteen` and `tone-dragonfruit`. Four more are named for what they mean, and are the same colors under another name.

| Class | Is | Use for |
|-------|----|---------|
| `tone-accent` | `tone-persimmon` | Something new, or the brand's own mark |
| `tone-normal` | `tone-pandan` | Something went well, or is running |
| `tone-warning` | `tone-durian` | Something needs a look |
| `tone-critical` | `tone-lychee` | Something failed, or will be lost |

Write the meaning where there is one. Write the fruit for a kind of thing that has none, such as a kind of file.

Read the variables for a shape of your own.

```html
<span class="tone-pandan rounded-grape bg-(--tone-soft) px-2 py-1 text-label-sm text-(--tone-soft-text) inset-ring inset-ring-(--tone-ring)">Synced</span>
```

Put words on a soft fill in the soft text. The ink is for a plain surface. On its own fill it is held to the 3:1 of a mark, so an icon there may take it and words may not.

Everything inside a toned element takes its tone: the icon of a toned panel, and a badge or a link inside it. Put `tone-none` on a part that should be neutral again.

```html
<div class="tone-warning rounded-lychee bg-(--tone-soft) p-4 text-(--tone-soft-text)">
  Two folders could not be read.
  <span class="badge tone-none">2</span>
</div>
```

A tone takes the appearance of the island it is drawn in, wherever its class sits: on the island, inside it or around it.

A tone costs nothing until a page names it: a stylesheet carries only the tones in its source. A browser without `color-mix()` gets none, and a component then shows in its neutral look.

Tones are defined in `src/lib/semantic.ts`, beside the roles. The token check holds each to its floors on every surface, in every appearance. Persimmon's values are the accent roles' and lychee's the danger roles', which a test holds equal, so a soft button and a badge of one fruit match. A tone reads the palette and not a role: giving a role another color in an app does not move a tone.

### Appearance

Dark is the default and needs nothing. Light is opt-in. Increased contrast follows the system setting.

| Attribute | Result |
|-----------|--------|
| `data-theme="dark"`, or nothing | Dark |
| `data-theme="light"` | Light |
| `data-theme="system"` | Follows the system |
| `data-contrast="more"` | Increased contrast, for previews and manual switches |
| `data-contrast="standard"` | Standard contrast, even when the system asks for more |

Set the attribute on `<html>` for the whole page, or on any element for an island. Put `data-contrast` on `<html>` or beside `data-theme`.

An island switches every role and the text color inside it. It paints no background, so give it `bg-canvas` or a surface class. Islands nest, and the nearest `data-theme` decides. Contrast follows the first of these that is set: `data-contrast` on the element that set the theme, `data-contrast` on `<html>`, then the system.

A shadow root that loads the theme starts again: dark, at the system's contrast. The attributes on `<html>` don't reach into it, so set them on an element inside.

```html
<html lang="en" data-theme="system">
```

The theme's classes and the role utilities follow the appearance. Raw fruit utilities stay as written.

### Paper

A page or an island that follows the system prints in light. A page that is dark by default or by choice prints as it is, because its raw dark utilities would not follow the roles. To print one in light, set `data-theme="light"` on `<html>` in a `beforeprint` listener and put it back in `afterprint`.

### Forced colors

In forced colors, such as a Windows contrast theme, the browser paints its own palette and drops every box shadow. Tones and rings disappear.

The component classes handle it. An outline stands in for each ring. A highlighted row and the selected segment get a frame in the system's highlight color. Disabled controls are grayed at full opacity. Focus rings stay. A checkbox, a radio and a toggle are the system's own controls there.

A surface you build from utilities needs its own outline there.

```html
<div class="bg-surface-card inset-ring inset-ring-hairline forced-colors:outline forced-colors:-outline-offset-1">
```

A mark drawn with a background alone, such as a status dot, takes the canvas color and vanishes. Give it a system color.

```html
<span class="size-2 rounded-orb bg-status-critical forced-colors:bg-[CanvasText]"></span>
```

### Canvas / panel / card tones

| Surface | Class | Role | Ring |
|---------|-------|------|------|
| Page canvas | Theme default on `<body>` | `canvas` | None |
| Panel / sidebar / nav | `surface-panel` | `surface` | 5% |
| Card | `surface-card` | `surface-card` | 10% |
| Floating (popover, menu) | `surface-floating` | `surface-floating` | 15% |
| Modal | `surface-modal` | `surface-modal` on a `scrim` | 20% |
| Well (recessed) | `surface-well` | `well` | 5% |

---

## 4. Radius vocabulary

Use the fruit radius classes below. Tailwind's default radius classes, from `rounded-sm` through `rounded-full`, aren't part of Bruhs.

| Class | Value | Use for |
|-------|-------|---------|
| `rounded-seed` | 4px | Tags and compact controls |
| `rounded-grape` | 8px | Buttons, inputs, badges |
| `rounded-lychee` | 14px | Cards, panels, sidebar items |
| `rounded-mango` | 22px | Hero tiles, media containers |
| `rounded-pomelo` | 36px | Marketing blocks and pull quotes |
| `rounded-orb` | full | Avatars, pills, toggles, dots |

Use directional variants for individual corners or edges, such as `rounded-l-grape`.

### Concentric nesting

Subtract the padding from the outer radius to get the inner radius. Use CSS variables to keep nested curves parallel.

```html
<div class="rounded-mango p-4 [--radius:var(--radius-mango)] [--padding:--spacing(4)]">
  <div class="rounded-[calc(var(--radius)-var(--padding))] p-4">inner</div>
</div>
```

---

## 5. Typography

Each text role class sets its Monaspace family. Keep that family by omitting `font-*` overrides on `.text-*` roles.

| Class | Font | Size | Weight | Use for |
|-------|------|------|--------|---------|
| `text-display-lg` | Krypton | clamp(40…72px) | 300 | Hero headlines |
| `text-display-md` | Krypton | clamp(32…56px) | 400 | Section heroes |
| `text-display-sm` | Krypton | clamp(28…44px) | 400 | Page headers |
| `text-h1` | Xenon | clamp(24…32px) | 500 | Primary headings |
| `text-h2` | Xenon | 24px | 500 | Section headings |
| `text-h3` | Xenon | 20px | 500 | Subsections |
| `text-h4` | Xenon | 18px | 500 | Component headings |
| `text-body-lg` | Neon | 18px | 400 | Lead paragraphs |
| `text-body` | Neon | 16px | 400 | Default prose |
| `text-body-sm` | Neon | 14px | 400 | Dense / secondary prose |
| `text-label-lg` | Argon | 16px | 500 | Form labels |
| `text-label` | Argon | 14px | 500 | UI labels, metadata |
| `text-label-sm` | Argon | 12px | 500 | Captions, annotations |
| `text-eyebrow` | Argon | 11px, uppercase | 500 | Label above a heading or group |
| `text-code-lg` | Neon | 16px | 400 | Code blocks |
| `text-code` | Neon | 14px | 400 | Code snippets |
| `text-code-sm` | Neon | 12px | 400 | Small code annotations |
| `text-button-lg` | Argon | 16px | 500 | Primary action buttons |
| `text-button` | Argon | 14px | 500 | Standard buttons |
| `text-button-sm` | Argon | 12px | 500 | Compact buttons, chips |
| `text-callout` | Radon | 18px | 400 | Pull quotes, asides |

### Rules

Use `font-semibold` or `font-medium` for emphasis. Bruhs omits `font-bold`.

Keep the heading role's line height. Add `text-balance` to headings and `text-pretty` to body paragraphs.

Limit prose width with `max-w-[65ch]` or `max-w-[72ch]`. Use `tabular-nums` for changing numbers.

Let inline elements inherit their parent's text role. A color class such as `text-fg` is fine on inline code. Reserve `text-code-*` roles for block code.

### Characters

Monaspace draws Latin, Greek, Cyrillic and Vietnamese, with arrows, math signs, box lines and blocks.

The fonts come in two folders. The five files in `fonts/` hold the characters most pages use. The five in `fonts/extended/` hold the rest, and a page fetches one only when it shows a character from it. Serve both folders.

An extended file weighs 445 to 796 KB. The browser fetches it once and keeps it. Greek, Cyrillic and box lines are in it. So are some everyday marks: the check mark `✓`, the filled circle `●`, the star `★`, and the shift and return signs `⇧` `↵`. One of them on a page brings the whole file.

Emoji stay with the system's emoji font. A sign that can be written as an emoji stays with the system too, such as the warning sign, with a variation selector after it or without. Chinese, Japanese and Korean stay with the system's font.

### Italics

Write `<em>`, or add `italic`. The text takes Monaspace's own slant, 11 degrees, with the letter shapes drawn for it. Add `not-italic` to stand text upright inside emphasis.

`<i>`, `<cite>`, `<dfn>`, `<var>` and `<address>` slant the same way. Weight and width still come from `font-semibold` and the like.

Text a highlighter sets italic with an inline style takes the slant too.

The browser never fakes a slant. A font with no italic of its own stays upright. So does Monaspace under `font-style: italic` written in a stylesheet of your own: add `italic` to the element, or set `font-variation-settings: "slnt" -11` beside it.

Leave `font-variation-settings` to the theme anywhere else. The slant is set there, and a value of your own replaces it.

### Joined symbols

Monaspace can draw a run of symbols as one, for code. It has nine sets. All are off until a class asks.

| Class | Set | Joins |
|-------|-----|-------|
| `font-ss01` | Equal symbols | `!=` `===` `=~` |
| `font-ss02` | Comparisons | `>=` `<=` |
| `font-ss03` | Arrows | `->` `<-` `-->` |
| `font-ss04` | HTML tags | `</` `/>` |
| `font-ss05` | F# shapes | `\|>` `<\|` |
| `font-ss06` | Markdown strings | `###` `+++` |
| `font-ss07` | Centered colon | `::` `:=` |
| `font-ss08` | Centered period | `..=` `..<` |
| `font-ss09` | Double arrows | `=>` `<=>` |

Add `font-ligatures` for all nine. Add `font-ligatures-none` to turn them off inside an element that turned them on.

The classes add up. Two on one element give both sets, and a class on a child keeps what its parent set. A class on a block reaches the code inside it.

```html
<pre class="code-block font-ligatures"><code>const next = (a) => a !== b;</code></pre>
```

Leave `font-feature-settings` to the theme, as with the slant.

### Long text

Put `prose` on the element that holds a guide, an article or a chat answer. Write plain HTML inside it.

```html
<article class="prose">
  <h2>Roles, not shades</h2>
  <p>Write the <em>job</em> a color does and let the theme pick the shade.</p>
</article>
```

`prose` sets headings, paragraphs, lists, links, emphasis, inline code, code blocks, quotes, rules, tables and pictures. `h1` to `h4` take the sizes of `text-h1` to `text-h4`. Start at the level the page needs.

Add `prose-sm` beside it for chat answers and dense panels. It sets the same in the small size.

Wrap a table in an element with `data-scroll`. A wide table then scrolls sideways inside its box. Give the box `tabindex="0"`, `role="region"` and an `aria-label`, so the keyboard reaches it and a screen reader can name it.

A word too long for its line breaks, in a heading as in a paragraph.

`prose` styles plain elements. A link or a list with a class of its own is left as it is, so a `btn` or a `segmented` inside long text looks as it does anywhere. A `pre` inside a `code-block` takes the code block's frame and no second one.

A block inside a list item or a quote, such as a code block under a step, keeps half the space the text's own blocks do.

A utility on an element inside wins over `prose`, with one exception: a code block's ground is always the theme's, whatever a highlighter writes on it. Keep a highlighter's own stylesheet in a layer, or its rules outrank the spacing here.

### Before the font loads

Monaspace is wider than the monospace fonts systems carry. Until it loads, the theme shows a system font resized to Monaspace's width and line height. Text keeps its line breaks when Monaspace arrives. There is nothing to set: every text role ends in the stand-ins, and so does a family class such as `font-krypton`.

Safari resizes the width and not the height. There the lines hold and the text shifts by a pixel. Safari before 17 resizes neither and shows the system font as it is.

End a font stack of your own in the same stand-ins.

```css
font-family: var(--font-neon), var(--font-fallback);
```

A character no Monaspace file has, such as a key sign, is drawn by the stand-in at Monaspace's width.

---

## 6. Elevation

Use background tones and inset rings to show depth.

| Step | Class | Dark | Light | Ring |
|------|-------|------|-------|------|
| Canvas | Theme default | `longan-950` | `longan-50` | None |
| Panel | `surface-panel` | `longan-900` | `longan-100` | 5% |
| Card | `surface-card` | `longan-800` | `rambutan-50` | 10% |
| Floating | `surface-floating` | Between `longan-800` and `longan-700` | `rambutan-50` | 15% |
| Modal | `surface-modal` | `longan-800` | `rambutan-50` | 20% |

In dark the steps lighten up to floating. A modal shares the card's tone: it sits over the scrim, with the strongest ring. In light the raised steps share the lightest tone, and the ring tells them apart.

Each `surface-*` class sets the tone and ring with `rounded-lychee` corners. Override the radius with a fruit radius class. Add `surface-interactive` to strengthen a clickable surface's ring on hover.

A ring is the ring ink at a strength: 5, 10, 15 or 20%. The ink is `rambutan-100` in dark and `longan-950` in light. Increased contrast multiplies each strength by 2.5. The strengths are `--ring-5` to `--ring-20`. Set a surface's own with `--surface-ring`, as in `hover:[--surface-ring:var(--ring-10)]`.

### Stacking layers

Prefer native `<dialog>` and `[popover]` elements. They use the browser's top layer. For other overlays, use a named stacking layer.

| Class | Value | Use for |
|-------|-------|---------|
| `z-raised` | 10 | Lifted above siblings |
| `z-sticky` | 20 | Sticky headers and toolbars |
| `z-overlay` | 40 | Backdrops behind overlays |
| `z-modal` | 50 | Custom drawers and modals |
| `z-popover` | 60 | Menus and command palettes (above a modal) |
| `z-toast` | 70 | Toasts |
| `z-tooltip` | 80 | Tooltips |

The values set the stacking order. Variables from `--z-raised` through `--z-tooltip` are available on `:root` for plain CSS.

### Bloom

Use `--shadow-bloom` for a persimmon glow on focus or active controls. Reserve it for deliberate attention.

```html
<button class="[box-shadow:var(--shadow-bloom)]">Focused</button>
```

Keep glows in persimmon.

---

## 7. Motion

Use the motion tokens to keep transitions consistent. Five durations and four easing curves are available as CSS variables and Tailwind utilities. Four named pairs enter and leave.

### Durations

| Token | Value | Use for |
|-------|-------|---------|
| `duration-blink` | 80ms | Brief selection feedback |
| `duration-fast` | 150ms | Hover, button press, small state changes (default) |
| `duration-standard` | 250ms | Expand, fade, slide |
| `duration-slow` | 400ms | Page transitions and large panels |
| `duration-bloom` | 600ms | Deliberate attention moments, bloom accents |

The default `transition` uses `duration-fast` at 150ms.

### Easings

| Token | Curve | Use for |
|-------|-------|---------|
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Default for most UI transitions |
| `ease-entrance` | `cubic-bezier(0, 0, 0, 1)` | Content entering view |
| `ease-exit` | `cubic-bezier(0.23, 1, 0.32, 1)` | Content leaving view |
| `ease-bloom` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Playful overshoot for brand accents |

### Enter and leave

A named animation is one class. Each way of entering has a way of leaving, and leaving is entering in reverse, sooner.

| Pair | What moves | Use for |
|------|------------|---------|
| `animate-fade-in`, `animate-fade-out` | Opacity alone | Something that appears in place: a tooltip, a row that has loaded, a page |
| `animate-rise-in`, `animate-rise-out` | Opacity, and 8px up from below | Something that comes from the bottom edge: a toast |
| `animate-drop-in`, `animate-drop-out` | Opacity, and 8px down from above | Something that opens under its button: a menu, a banner |
| `animate-pop-in`, `animate-pop-out` | Opacity, and a scale from 0.96 | Something that opens over the page: a dialog |

Entering takes `duration-standard` on `ease-entrance`. Leaving takes `duration-fast` on `ease-exit`. A leaving keeps its last frame, so something that has left stays out of sight until it is removed. An entrance leaves nothing behind once it has ended.

A fade moves nothing. While an element rises, drops or pops, anything fixed inside it is placed against the element and not the window, as with any element that moves. Put a fixed bar outside what moves, or fade the page that holds it.

```html
<div class="surface-floating animate-rise-in px-3 py-2">Saved</div>
```

A named animation takes `duration-*` and `ease-*` as a transition does. `animate-fade-in duration-bloom` fades in over 600ms. An element has one duration, so a transition on the same element takes it too. Give the leaving its own with a variant, as in `data-leaving:duration-fast`.

Entering needs nothing more: the class is on the element when it appears. Leaving needs the element to stay until its animation ends. A native `<dialog>` does that itself, with the transition its class has. For an element your code removes, write `data-leaving:animate-fade-out` on it, set `data-leaving`, and remove it when the animation ends.

With reduced motion no named animation runs. The new state lands at once, as the dialog's does, and nothing needs wrapping.

`--motion-distance` is how far a rise or a drop travels. `--motion-pop` is the size a pop starts from. Set either on an element to change it there.

### Rules

Use `transition` for the default duration. Name the changing property when possible, as in `transition-colors`.

Use an ease-out curve for anything entering or leaving view, `ease-entrance` or `ease-exit`. An ease-in curve starts slowly, which reads as lag at the moment someone is watching. Keep routine UI motion under 300ms; `duration-slow` and `duration-bloom` are for page transitions and brand moments.

Pair each duration with a suitable easing. Use `duration-standard ease-standard` for expanding content. Reserve `duration-bloom ease-bloom` for brand accents.

Respect `prefers-reduced-motion`. A named animation already does. Wrap a transition of your own that travels in `motion-safe:`.

Use a named animation for anything that enters or leaves. `bruhs-theme-lint` reports Tailwind's stock animations and a bracketed one.

Three things loop, and each says work is under way: a `spinner` turns, a `skeleton` breathes, and a `progress` with no value has a part that crosses its track. With reduced motion a skeleton and a progress hold still, and a spinner slows. Loop nothing else.

Keep routine transitions at 400ms or less. Durations over 1000ms are reserved for splash screens or onboarding.

---

## 8. Spacing

Use Tailwind's spacing scale, based on `--spacing: 0.25rem`. Choose the common values below for a consistent rhythm.

### Common patterns

| Context | Value | Why |
|---------|-------|-----|
| Icon to text | `gap-1.5` (6px) | Tight without touching |
| Form label to field | `gap-2` (8px) | Closely related content |
| Form field to field | `gap-6` (24px) | Clear separation |
| Card padding (compact) | `p-4` (16px) | Dense apps |
| Card padding (default) | `p-6` (24px) | Standard |
| Section to section | `gap-12 md:gap-16` (48/64px) | Room between sections |
| Page padding | `p-6 md:p-8` (24/32px) | More space on larger screens |

### Rules

Use `gap-*` on the parent to space flex or grid children. Keep margin utilities out of that spacing.

Use shorthand such as `p-4`. Split axes when a variant overrides one, as in `p-6 md:px-8`.

Use `--spacing(…)` for custom spacing values. It replaces raw pixels, `calc(var(--spacing)*…)` and `theme(spacing.…)`.

---

## 9. Responsive breakpoints

Start with the mobile layout. Use Tailwind's default breakpoints to adapt it for larger screens.

| Breakpoint | Minimum width |
|------------|---------------|
| `sm:` | 640px |
| `md:` | 768px |
| `lg:` | 1024px |
| `xl:` | 1280px |
| `2xl:` | 1536px |

### Layout shifts

| Shift | At breakpoint |
|-------|---------------|
| One to two columns | `md:` (768px) |
| Two to three columns | `lg:` (1024px) |
| Three to four columns | `xl:` (1280px) |
| Hidden navigation to visible sidebar | `lg:` (1024px) |
| Page padding from 24px to 32px | `md:` (768px) |
| Section gap from 48px to 64px | `md:` (768px) |

### Typography

Display roles and `text-h1` use `clamp()` to scale with the viewport. Other heading roles use fixed sizes. Keep the size set by each role instead of adding `md:text-*` overrides.

Body text uses a fixed size. If a dense layout uses `text-body-sm`, enlarge it on mobile with `max-sm:text-base/6`.

### Under a finger

With a coarse pointer the theme sizes its own controls. A touch screen is known by its pointer and not by its width: a tablet on its side is as wide as a laptop.

| Kind | What happens | Which |
|------|--------------|-------|
| A control that stands alone | Keeps its look. Room 44px tall sits around it and draws nothing. | `btn`, with `btn-sm`, and the button in a heading of a `table`. `btn-icon` takes 48px both ways. |
| A row in a stack | Grows to 44px | `menu-item`, `tab`, `segmented-item`, the summary of a `disclosure`, the links of a `breadcrumb`, `choice` |
| A field | 44px tall | `input`, `select`. `input-sm` and `select-sm` are set in 16px type, which a phone does not zoom the page for. |
| A choice control | 20px, from 16. A toggle is 44 by 24. | `checkbox`, `radio`, `toggle` |

A checkbox, a radio or a toggle takes no room it does not draw. Set it in a `choice`, whose row is the room and is as wide as its column under a finger. Outside one, give it a row 44px tall of your own.

A small button's room reaches 7px above and below it, and an icon button's 8px past it on every side. Leave 8px or more between such a button and the control next to it, so a press on one never lands in the room of the other.

A control of your own needs its size written. Ask for it by the pointer: `pointer-coarse:min-h-11`.

### Rules

Use `min-h-dvh` for full viewport height.

Keep touch targets at least 44px square at every breakpoint. The theme's classes do, as above.

Adjust dividers when the column count changes. See section 10.28.

---

## 10. Component patterns

Use the component classes in `@bruhs/theme`. They live in `src/styles/components.css` and share the design rules across apps.

Utilities on the same element override component defaults. Use `btn btn-primary w-full` for a full width button or `surface-card rounded-mango` for a different radius.

### 10.1 Buttons

Use `btn` with a tone class. Add `btn-sm` for a smaller button. Use `btn-icon` for a square button that shows only an icon.

```html
<button type="button" class="btn btn-primary">Save</button>
<button type="button" class="btn btn-soft">Cancel</button>
<button type="button" class="btn btn-outline">Details</button>
<button type="button" class="btn btn-ghost">Skip</button>
<button type="button" class="btn btn-soft-danger">Remove</button>
<button type="button" class="btn btn-danger">Delete account</button>
<button type="button" class="btn btn-soft btn-sm">Resend code</button>
```

Use one `btn-primary` per page or dialog. Match its ring to its fill.

Use `btn-soft-danger` for destructive actions. Choose `btn-danger` when deletion is the main action.

The default button is about 37px tall. `btn-sm` is about 30px. Use at most two sizes per surface.

Set `disabled` on a button to prevent activation and show disabled styles. With `aria-disabled="true"`, the styles apply but your code must prevent activation. This also applies to links with `class="btn"`.

Match the padding beside an icon to the vertical padding. Use `pl-2` for a leading icon or `pr-2` for a trailing icon.

Give icon buttons an `aria-label`. On a touch screen a button keeps its size and takes room around it that draws nothing: 44px tall, and 48px both ways for `btn-icon`. See Under a finger in section 9.

```html
<button type="button" class="btn btn-primary pl-2">
  <span class="icon-magnifying-glass"></span>
  Search
</button>
<button type="button" class="btn btn-outline pr-2">
  Continue
  <span class="icon-caret-right"></span>
</button>
<button type="button" class="btn btn-ghost btn-icon" aria-label="Close">
  <span class="icon-x"></span>
</button>
```

### 10.2 Text input and textarea

Put `input` on a text field or a textarea. Set it in a `field` with its label: see section 10.13.

```html
<div class="field">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" placeholder="you@bruhs.dev" class="input" />
</div>
<textarea id="bio" name="bio" rows="3" class="input"></textarea>
```

Set `aria-invalid="true"` for the lychee error state. Point `aria-describedby` to the error message. The focus ring stays inside the field.

Add `input-sm` for a small field beside a small button. It is as tall as `btn-sm`.

```html
<input name="filter" placeholder="Filter" aria-label="Filter" class="input input-sm" />
```

### 10.3 Surfaces

Choose a surface class from section 6 to set its background and ring.

```html
<div class="surface-card p-6">
  <h3 class="text-h3 text-fg mb-2">Card title</h3>
  <p class="text-body text-fg-secondary">Card body.</p>
</div>
<a href="/settings" class="surface-panel surface-interactive block p-5">Settings</a>
```

### 10.4 Dialog

Add `dialog` to a native `<dialog>` and open it with `showModal()`. The class sets the modal surface and `rounded-mango` corners. It adds a longan backdrop and a 250ms entrance animation. Reduced motion skips the animation.

```html
<dialog id="trash" class="dialog" aria-labelledby="trash-title">
  <form method="dialog" class="flex flex-col gap-4">
    <h2 id="trash-title" class="text-h3">Move to Trash?</h2>
    <p class="text-body-sm text-fg-secondary">You can restore the file until you empty the Trash.</p>
    <div class="flex justify-end gap-3">
      <button type="submit" value="cancel" class="btn btn-ghost">Cancel</button>
      <button type="submit" value="confirm" class="btn btn-danger">Move to Trash</button>
    </div>
  </form>
</dialog>
```

For a dialog that a press outside should close, add `closedby="any"`. Newer browsers close it themselves, and the theme's script closes it where they don't. A press on the dialog's own padding is a press inside it.

### 10.5 Menu, listbox and command palette

Use `popover` for a floating menu surface and `menu-item` for each row. The surface works on a `[popover]` element or a positioned div. A positioned div uses `z-popover`.

The row under the pointer takes the plain fill. So does the row the arrow keys are on: mark it with `data-highlighted`.

```html
<div class="popover w-64" role="menu" aria-label="File">
  <button type="button" class="menu-item" role="menuitem">Rename</button>
  <button type="button" class="menu-item" role="menuitem" data-highlighted>Duplicate</button>
  <button type="button" class="menu-item" role="menuitem" aria-disabled="true">Share</button>
  <button type="button" class="menu-item menu-item-danger" role="menuitem">Move to Trash</button>
</div>
```

The row that is the choice made takes the selection tint, and keeps it under the pointer. Mark it with the state its role has: `aria-checked`, `aria-selected`, `aria-pressed` or `aria-current`. Where none fits, `data-selected` does the same. An attribute that says `"false"` marks nothing, so a library that writes one on every row is safe.

```html
<div class="popover w-64" role="menu" aria-label="Copy format">
  <button type="button" class="menu-item" role="menuitemradio" aria-checked="true">Class<span class="icon-check ml-auto"></span></button>
  <button type="button" class="menu-item" role="menuitemradio" aria-checked="false">Variable</button>
  <button type="button" class="menu-item" role="menuitemradio" aria-checked="false">Hex</button>
</div>
```

Say the choice with a mark or a word as well, as the check does here. The tint alone is gone in forced colors, where both kinds of row take the same frame.

In a list whose focus stays in a field, such as a command palette, the row the arrow keys are on is the choice: it carries `aria-selected="true"` and takes the tint. See section 10.27.

A menu on a native popover opens from a button with `popovertarget`. The browser closes it on Escape or a press outside, and gives focus back. A row that should close the menu when it is pressed names it too, with `popovertargetaction="hide"`.

```html
<button type="button" class="btn btn-soft" popovertarget="file-menu" aria-haspopup="menu">File</button>
<div id="file-menu" popover class="popover w-64" role="menu" aria-label="File">
  <button type="button" class="menu-item" role="menuitem" popovertarget="file-menu" popovertargetaction="hide">Rename</button>
  <button type="button" class="menu-item" role="menuitem" popovertarget="file-menu" popovertargetaction="hide">Duplicate</button>
</div>
```

With the theme's script, the menu opens with focus on the row that is checked or selected, or on its first. Up, Down, Home and End move among the rows that can be used, and a letter jumps to the next row that starts with it. The same keys work in any element with `role="menu"` or `role="listbox"`. Without the script, Tab moves through its rows.

Where the browser can place one thing by another, the menu opens under the button that opened it, 4px away, and flips to the side with room near an edge. Elsewhere the theme's script places it the same way. With neither, it opens in the middle of the window.

A popover shown by a script alone, with no button that opened it, has nothing to open under. Where the browser can place one thing by another it then opens at the top left corner of the window, 4px down, and not in the middle. For such a popover, and for one your own script places, write `position-area: none` on it and place it yourself. With `inset: 0` and `margin: auto` beside that, it opens in the middle, as a browser's own popover does.

A row that can't be used takes `aria-disabled="true"`, or `disabled` when it is a button.

Add `menu-item-danger` to a destructive row. It rests in the critical color and takes the soft danger fill when highlighted. Don't color a row with a text utility instead: the critical color alone is 3.50:1 on a highlighted row in dark.

### 10.6 Tooltip

Use `tooltip` for the bubble. Show it on hover and keyboard focus. Give the trigger an `aria-label` or connect it to the tooltip with `aria-describedby`.

```html
<button type="button" class="group relative btn btn-ghost btn-icon" aria-describedby="tip">
  <span class="icon-link-simple"></span>
  <span id="tip" role="tooltip" class="tooltip absolute bottom-full left-1/2 mb-2 -translate-x-1/2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Copy link</span>
</button>
```

### 10.7 Segmented control

Use a segmented control to choose one of two to four views. Mark the active item with the ARIA state that matches its role. The class reads `aria-pressed`, `aria-selected` and `aria-checked`.

```html
<div class="segmented" role="group" aria-label="View">
  <button type="button" class="segmented-item" aria-pressed="true">Preview</button>
  <button type="button" class="segmented-item" aria-pressed="false">Code</button>
</div>
```

Where the browser can tie one thing to another, the raised part slides from the item that was pressed to the one that is. Elsewhere, and for reduced motion, it moves at once. Nothing is asked of the markup.

### 10.8 Code and keys

```html
<pre class="code-block"><code>pnpm add @bruhs/theme</code></pre>
<p class="text-body">Run <code class="code-inline">pnpm check</code> first.</p>
<kbd class="kbd">⌘</kbd><kbd class="kbd">K</kbd>
```

Use `code-block` for horizontal scrolling instead of wrapping. Remove the syntax highlighter's background so the block's background shows.

### 10.9 Spinner

```html
<span class="spinner size-4 text-fg-secondary" aria-hidden="true"></span>
```

Set the spinner's size with `size-*` or the font size. Set its color with a text color class. Use `--spinner-width` to change the default 2px stroke.

Pair it with visible text or label its button. The spinner slows down for reduced motion.

### 10.10 Empty, error and 404 states

```html
<main class="empty-state min-h-dvh">
  <p class="text-eyebrow text-fg-tertiary">404</p>
  <h1 class="text-h1">This page doesn't exist</h1>
  <p class="text-body-sm">Go to the home page to find what you need.</p>
  <a href="/" class="btn btn-primary mt-4">Go home</a>
</main>
```

Give each empty state one action. Say what's missing and what to do next.

### 10.11 Badge

Use `badge` for a status or a kind of thing. It is soft, in the neutral tone. A tone class beside it gives it a fruit: see Tones in section 3.

```html
<span class="badge">Draft</span>
<span class="badge tone-pandan">Synced</span>
<span class="badge tone-critical">Failed</span>
```

Add `badge-outline` for a quieter one, with an edge and no fill.

```html
<span class="badge badge-outline tone-persimmon">Beta</span>
```

Put an icon inside it at `size-3.5`. Match the padding beside the icon to the padding above it, as on a button: `pl-1` for a leading icon and `pr-1` for a trailing one.

```html
<span class="badge tone-normal pl-1">
  <span class="icon-pulse size-3.5"></span>
  Live
</span>
```

Write the meaning where there is one: `tone-normal`, `tone-warning`, `tone-critical`, `tone-accent`. Say the state in the badge's words too, since a color alone says nothing in forced colors.

In a `menu-item`, which can be highlighted or chosen, a badge takes the stronger of its colors by itself: a neutral one the row's text color, and an outline one its soft text. Its usual colors fall under 4.5:1 on a row's fill.

A badge is a label. Use a button for something that can be pressed.

### 10.12 Link

Use `link` for a text link outside long text. Inside `prose` a plain link already looks the same.

```html
<a href="/icons" class="link">See every icon</a>
```

Add `link-quiet` for one in the color of the words around it, as in a footer or a note under a field. A tone gives a link a fruit.

```html
<p class="text-body-sm text-fg-secondary">Read the <a href="/privacy" class="link link-quiet">privacy note</a>.</p>
<a href="https://bruhs.dev" class="link tone-durian">bruhs.dev</a>
```

An icon inside a link takes `ml-1` after the words or `mr-1` before them.

```html
<a href="/start" class="link"><span class="icon-arrow-left mr-1"></span>Back</a>
```

Its line is at 40% of its color and whole under the pointer. Keep a line on a link in running text: color alone doesn't mark it.

### 10.13 Field

Use `field` for a control with its label above it and the words under it. It sets them 8px apart. A plain `label` inside it takes the label type.

```html
<div class="field">
  <label for="handle">Handle</label>
  <input id="handle" name="handle" class="input" aria-describedby="handle-help" />
  <p id="handle-help" class="field-help">Letters, numbers and dashes.</p>
</div>
```

Use `field-help` for a hint and `field-error` for what went wrong. Point `aria-describedby` at whichever one shows, and set `aria-invalid="true"` on a control with an error. An error says what is wrong and how to fix it in words, so it needs no icon.

```html
<div class="field">
  <label for="taken">Handle</label>
  <input id="taken" name="handle" value="bruh" class="input" aria-invalid="true" aria-describedby="taken-error" />
  <p id="taken-error" class="field-error">That handle is taken. Choose another.</p>
</div>
```

A group of choices is a `fieldset` with the same class. Its `legend` is the label.

```html
<fieldset class="field">
  <legend>Tell me</legend>
  <label class="choice"><input type="checkbox" name="finished" class="checkbox" /><span>When a scan finishes</span></label>
  <label class="choice"><input type="checkbox" name="full" class="checkbox" /><span>When the disk is nearly full</span></label>
</fieldset>
```

A label with a class keeps its own type, so `sr-only` still hides one.

### 10.14 Select

Put `select` on an element around a native `<select>`. The wrapper draws the field and the caret. The control inside keeps its own menu, its keyboard and its place in a form.

```html
<div class="field">
  <label for="fruit">Favorite fruit</label>
  <span class="select">
    <select id="fruit" name="fruit">
      <option>Lychee</option>
      <option>Persimmon</option>
      <option>Durian</option>
    </select>
  </span>
</div>
```

The wrapper shows focus, an error and a disabled control by looking at the select inside it. Set `aria-invalid="true"` or `disabled` on the `<select>`, as on an `input`.

Alone, it is as wide as its longest option. In a `field` it fills the width, and `w-full` does the same anywhere else.

Add `select-sm` for the small size. It is as tall as `input-sm` and `btn-sm`.

```html
<span class="select select-sm">
  <select name="sort" aria-label="Sort">
    <option>By size</option>
    <option>By name</option>
  </select>
</span>
```

For a leading icon, put it in the wrapper before the select and move the select's text clear of it.

```html
<span class="select">
  <span class="icon-leaf col-start-1 row-start-1 ml-3 text-accent"></span>
  <select name="season" aria-label="In season" class="pl-9">
    <option>Lychee</option>
    <option>Persimmon</option>
  </select>
</span>
```

Use it for a select that drops a menu. A list that shows several rows at once, with `multiple` or `size`, has no caret to draw.

### 10.15 Checkbox

Put `checkbox` on a native checkbox. Its mark is the theme's `check` icon, in the color of a primary button's label.

Use `choice` to set it beside its words. A press on the words reaches the control. With a mouse the row ends at its words. Under a finger it is the whole row. A second line goes in `field-help`.

```html
<label class="choice">
  <input type="checkbox" name="finished" class="checkbox" />
  <span>When a scan finishes</span>
</label>
<label class="choice">
  <input type="checkbox" name="full" class="checkbox" checked />
  <span>When the disk is nearly full<span class="field-help">Under 10% free.</span></span>
</label>
```

A checkbox that stands for a group shows a bar when only some of the group is chosen. HTML has no attribute for that, so mark the box `data-indeterminate`. The theme's script shows such a box partly chosen for as long as it carries the mark. Without that script, set `input.indeterminate = true` in one of your own.

```html
<input type="checkbox" name="all" aria-label="Every folder" class="checkbox" data-indeterminate />
```

Set `aria-invalid="true"` on one that must be chosen and is not. It takes a critical edge. Say what is wrong in a `field-error` too.

It is 16px. A size utility beside the class changes that, and the mark follows.

### 10.16 Radio

Put `radio` on a native radio. Give a group one `name`, and set it in a `fieldset` with a `legend`.

```html
<fieldset class="field">
  <legend>Appearance</legend>
  <label class="choice"><input type="radio" name="look" value="dark" class="radio" checked /><span>Dark</span></label>
  <label class="choice"><input type="radio" name="look" value="light" class="radio" /><span>Light</span></label>
</fieldset>
```

A group that must be chosen and is not is wrong as a group. Mark the group, which is where ARIA puts it: `role="radiogroup"` and `aria-invalid="true"` on the fieldset. Each radio takes a critical edge until one is chosen. Say what is wrong in a `field-error` too.

```html
<fieldset class="field" role="radiogroup" aria-invalid="true" aria-describedby="plan-error">
  <legend>Plan</legend>
  <label class="choice"><input type="radio" name="plan" value="month" class="radio" /><span>By the month</span></label>
  <label class="choice"><input type="radio" name="plan" value="year" class="radio" /><span>By the year</span></label>
  <p id="plan-error" class="field-error">Choose a plan to continue.</p>
</fieldset>
```

Use radios for two to five choices that should all be seen. Use a select for more.

### 10.17 Toggle

A toggle is a checkbox with `role="switch"`. Put `toggle` on it.

```html
<label class="choice">
  <input type="checkbox" role="switch" name="background" class="toggle" />
  <span>Scan in the background</span>
</label>
```

Its knob is a quiet gray when it is off, and the color of a primary button's label when it is on.

Use a toggle for a setting that takes effect at once. Use a checkbox for one that waits for a Save. With no words beside it, give it an `aria-label`.

### 10.18 Tabs

Put `tabs` on the list and `tab` on each tab. The chosen tab takes the text color and a line under it in the accent. A list that does not fit scrolls sideways.

Tabs that swap a panel are buttons with `role="tab"`. The chosen one carries `aria-selected="true"`. Every other one carries `tabindex="-1"`, so Tab reaches the list once and the arrow keys move inside it. Each names its panel with `aria-controls`, and a panel that is not shown is `hidden`.

```html
<div class="tabs" role="tablist" aria-label="Scan">
  <button type="button" class="tab" role="tab" id="tab-size" aria-controls="panel-size" aria-selected="true">By size</button>
  <button type="button" class="tab" role="tab" id="tab-kind" aria-controls="panel-kind" aria-selected="false" tabindex="-1">By kind</button>
</div>
<div role="tabpanel" id="panel-size" aria-labelledby="tab-size" tabindex="0">…</div>
<div role="tabpanel" id="panel-kind" aria-labelledby="tab-kind" tabindex="0" hidden>…</div>
```

The theme's script, `@bruhs/theme/script`, chooses a tab on a press, and on Left, Right, Home and End, which also move focus. It sets `aria-selected`, `tabindex` and `hidden`, and passes over a tab that can't be chosen. Then it fires `bruhs:select` on the list, with the tab as `detail.item`. Without the script, leave `hidden` off and every panel shows.

An app that owns the choice changes nothing: it handles the press and renders the same attributes, and an arrow key reaches it as a press. To refuse a choice, call `preventDefault()` on the click.

Tabs that are pages are links in a `nav`, and need no script. Mark the page with `aria-current="page"`.

```html
<nav class="tabs" aria-label="Settings">
  <a href="/settings" class="tab" aria-current="page">General</a>
  <a href="/settings/scans" class="tab">Scans</a>
</nav>
```

A count inside a tab is plain text in the tertiary color, as in `<span class="text-fg-tertiary">12</span>`. A tab that can't be chosen takes `disabled`, or `aria-disabled="true"` when it is a link.

Where the browser can tie one thing to another, the line slides from the tab that was chosen to the one that is. Elsewhere, and for reduced motion, it moves at once.

Use tabs for views that each fill the space under them. For two to four views of the same thing in one place, `segmented` stays the choice.

### 10.19 Breadcrumb

Put `breadcrumb` on the list, inside a `nav` named "Breadcrumb". The class draws the carets between the items, so none is written and none is read out. The current place carries `aria-current="page"` and is no link.

```html
<nav aria-label="Breadcrumb">
  <ol role="list" class="breadcrumb">
    <li><a href="/">Macintosh HD</a></li>
    <li><a href="/library">Library</a></li>
    <li><span aria-current="page">Caches</span></li>
  </ol>
</nav>
```

A long name is cut at 15rem with an ellipsis. A screen reader still reads all of it. A place that script opens is a `button` in place of a link.

### 10.20 Disclosure

Put `disclosure` on a native `details`. The class draws a caret before the summary's words, which turns when it opens. The keyboard, the state and the browser's search within the page are the element's own, so it needs no script.

```html
<details class="disclosure">
  <summary>What counts as a cache?</summary>
  <p>Files an app can make again. Clearing them is safe.</p>
</details>
```

Several in a `disclosure-group` sit on hairlines. Give them one `name` and the browser keeps one open at a time, where it knows the attribute. Elsewhere each opens by itself.

```html
<div class="disclosure-group">
  <details class="disclosure" name="about" open>
    <summary>What counts as a cache?</summary>
    <p>Files an app can make again. Clearing them is safe.</p>
  </details>
  <details class="disclosure" name="about">
    <summary>Where do deleted files go?</summary>
    <p>To the Trash, until you empty it.</p>
  </details>
</div>
```

Where the browser can size a box to its contents over time, a disclosure eases open and shut. Elsewhere, and for reduced motion, it opens at once.

What a disclosure holds is set in the small body type, in the secondary color, and starts under the summary's words. Don't put in one anything a person must read to go on.

### 10.21 Table

Put `table` on a native `table`. Rows sit on hairlines, with no stripes. Numbers sit right, with `text-right tabular-nums` on their cells. The class is written for the element. On a div the name is Tailwind's own utility, and draws nothing of this.

```html
<table class="table table-hover">
  <thead>
    <tr>
      <th scope="col" aria-sort="none"><button type="button">Name</button></th>
      <th scope="col">Kind</th>
      <th scope="col" aria-sort="descending" class="text-right"><button type="button">Size</button></th>
    </tr>
  </thead>
  <tbody>
    <tr aria-selected="true">
      <td>Xcode</td>
      <td><span class="badge tone-blueberry">Apps</span></td>
      <td class="text-right tabular-nums">38.7 GB</td>
    </tr>
    <tr>
      <td>node_modules</td>
      <td><span class="badge tone-pandan">Code</span></td>
      <td class="text-right tabular-nums">12.4 GB</td>
    </tr>
  </tbody>
</table>
```

`table-hover` lights the row under the pointer. Use it where a row opens something. `table-compact` is the dense one. A `caption` names the table, and a `tfoot` holds its totals.

A column that sorts has a button in its heading and `aria-sort` on the heading. The class draws the arrow from that: both ways for `none`, up for `ascending` and down for `descending`. In a heading set right, the arrow comes before the words, so the words end where the numbers do. Sorting the rows is the app's. On a press it reorders them and sets `aria-sort` on each heading.

A row with `aria-selected="true"` takes the selection tint. Say the choice some other way as well, such as a checked box in the row. The tint alone is gone in forced colors, where the row takes a frame. A box that chooses a row goes in a `choice`, which is its 44px under a finger.

A badge in a row that can be lit or chosen takes the stronger of its colors, as it does in a `menu-item`. Other text in such a row is secondary at most.

A wide table goes in a box that scrolls sideways and can take focus. A number keeps its unit beside it with `whitespace-nowrap` on its cell.

```html
<div class="overflow-x-auto" role="region" aria-label="Largest files" tabindex="0">
  <table class="table">…</table>
</div>
```

The box is how the keyboard scrolls the table. Where the table holds something that takes focus, such as a heading that sorts or a box that chooses a row, focus already reaches inside and the box needs no `tabindex`, role or name.

A table in long text keeps the look `prose` gives it. One that carries `table` keeps the class's look there.

### 10.22 Alert

Use `alert` for a message that stays on the page, and `alert-title` for its first line. It is neutral unless a tone says what it is: `tone-critical`, `tone-warning` or `tone-normal`, or any fruit.

```html
<div class="alert tone-critical" role="alert">
  <span class="icon-warning-circle"></span>
  <div>
    <p class="alert-title">Couldn't move 3 files</p>
    <p>They are in use. Close the apps that have them open and try again.</p>
  </div>
  <button type="button" class="btn btn-soft-danger btn-sm">Try again</button>
</div>
```

With an icon first, an alert has two columns, and everything after the icon lines up with the words, so an action sits under them. The icon takes the tone's ink and the words its soft text. Say what the alert is with the icon and the words as well: color alone is not read by everyone.

Give it `role="alert"` when it appears because something failed, and `role="status"` when it reports something that went well.

Everything inside a toned alert takes its tone. A `link` there takes the alert's own color and keeps its line. A badge or a meter that should stay neutral takes `tone-none`.

### 10.23 Progress and meter

Put `progress` on a native `progress` and `meter` on a native `meter`. They share one look: a 6px track, filled in the accent. A tone class beside either, such as `tone-pandan`, fills it in that tone's ink.

```html
<label for="scan">Scanning</label>
<progress id="scan" class="progress" value="40" max="100">40%</progress>
```

A `progress` shows how far work has got. With no `value` it has a part that crosses the track, for work whose length is not known. The part holds still for reduced motion.

```html
<meter class="meter" min="0" max="995" low="700" high="900" optimum="0" value="983">983 GB of 995 GB</meter>
```

A `meter` shows a measure, such as how full a disk is. Given `low`, `high` or `optimum`, it takes the status colors as the browser judges its value: normal, warning or critical. The words beside it must say the same, since its color is all the bar itself says. A meter with none of the three is a plain share, in the accent or a tone.

Give each a name with a `label` or an `aria-label`. Put the value in words between its tags, for a browser that draws neither element.

### 10.24 Skeleton

Use `skeleton` to hold a place while something loads. Size it with utilities.

```html
<section aria-label="Largest files" aria-busy="true">
  <p class="sr-only">Loading</p>
  <div class="skeleton h-3 w-2/3" aria-hidden="true"></div>
  <div class="skeleton mt-3 h-3 w-1/2" aria-hidden="true"></div>
</section>
```

A skeleton is decoration. Hide each one from a screen reader, and say "Loading" once in the region it sits in, with `aria-busy="true"` on the region. It breathes, and holds still for reduced motion.

Show a skeleton where the shape of what is coming is known. Use a `spinner` where it is not.

### 10.25 Sheet

Put `sheet` on a native `dialog` in place of `dialog`. It sits at the foot of the window, as wide as it, and rises into place. Open it with `showModal()`. Escape or a form with `method="dialog"` closes it.

```html
<dialog id="share" class="sheet" aria-labelledby="share-title">
  <form method="dialog" class="flex flex-col gap-1 p-2">
    <h2 id="share-title" class="px-3 pt-3 pb-1 text-label text-fg-secondary">Final cut of the trip</h2>
    <button value="link" class="menu-item"><span class="icon-link-simple"></span>Copy link</button>
    <button value="cancel" class="btn btn-soft mt-2">Cancel</button>
  </form>
</dialog>
```

Use a sheet on a phone, for a short list of actions or a few settings that belong to what is under it. It is never taller than the window, and what it holds scrolls. It keeps clear of the home indicator by itself.

On a wide window a sheet as wide as the window is too much. Give it a width and center it, as in `sheet sm:mx-auto sm:max-w-md`, or use `dialog` there.

### 10.26 Toast

A toast is a message that leaves by itself: "Link copied", or "Message deleted" with an Undo. Put `toast` on each, and stack them in a `toaster`, which is the bottom right corner of the window and the foot of a phone.

```html
<div class="toaster" role="region" aria-label="Notifications">
  <div class="toast" role="status">
    <span class="icon-trash"></span>
    <p>Message deleted</p>
    <button type="button" class="btn btn-ghost btn-sm">Undo</button>
  </div>
  <div class="toast tone-critical" role="alert">
    <span class="icon-warning-circle"></span>
    <p>Couldn't save the scan</p>
  </div>
</div>
```

A toast floats over the page, so it is a floating surface and stays whole: the page would show through a tint. Only its icon takes the tone. One that reports a failure is `role="alert"`, and any other is `role="status"`.

A toast rises in when it is added. Set `data-leaving` on it and it sinks out. Remove it when that animation ends. Neither runs for reduced motion.

With the theme's script, `toast()` makes a toast and takes it away:

```js
import { toast } from "@bruhs/theme/script";

toast("Link copied");
toast("Message deleted", { icon: "icon-trash", action: { label: "Undo", run: restore } });
toast("Couldn't save the scan", { tone: "tone-critical", icon: "icon-warning-circle", duration: 0 });
```

`tone` and `icon` are classes, written whole: Tailwind writes a tone's rule and an icon's only where it reads the class in your own source. A toast with `tone-critical` is an alert, and any other is a status.

Three show at once and the rest wait their turn. A toast stays 5 seconds, or 10 with an action, and `duration` sets another length in milliseconds. At `duration: 0` it stays until it is dismissed, and has a close button named "Dismiss", or what the toaster's `data-dismiss` says. The clock stops while the pointer or focus is on a toast and while the page is hidden. `toast()` gives back a handle, and its `dismiss()` takes the toast away.

The script uses the page's `toaster` where it is fixed to the window, and makes one at the end of `body` when there is none. While a dialog is open over the page, everything outside it is out of reach of a press and of a screen reader. So a toast then goes into a corner inside the dialog: the dialog's own `toaster`, or one the script makes there, which stands where the page's does and is gone when it empties. When the dialog closes, a toast still on show comes back to the page's corner. A toast also comes along when a router swaps the page.

F8 moves focus to the newest toast's button, or to the corner when no toast has one. A toast's clock stops while focus is on it, and focus goes back where it came from when the toast leaves.

Write one short sentence, and one action at most. A toast is never the only place for something a person must act on: that is an alert, which stays.

A `toaster` written in the page can be moved with utilities, as in `toaster right-auto left-4`. A press between two toasts reaches the page under them.

### 10.27 Command palette

Put `palette` beside `dialog` for a list of commands or results that a person searches. `palette-field` holds an icon, the field and the close button. `palette-list` holds the rows, which are `menu-item`. `palette-heading` names a group. `palette-status` is the line for when nothing matches. `palette-keys` shows the keys that work, where there is a keyboard to press.

```html
<dialog class="dialog palette" aria-label="Commands">
  <div class="palette-field">
    <span class="icon-magnifying-glass"></span>
    <input type="text" role="combobox" aria-expanded="true" aria-controls="commands" aria-autocomplete="list" aria-activedescendant="command-scan" aria-label="Search commands" placeholder="Search commands" />
    <form method="dialog">
      <button class="btn btn-ghost btn-sm" aria-label="Close"><kbd class="kbd pointer-coarse:hidden">Esc</kbd><span class="icon-x hidden pointer-coarse:block"></span></button>
    </form>
  </div>
  <div class="palette-list" id="commands" role="listbox" aria-label="Commands">
    <p class="palette-heading" role="presentation">Scan</p>
    <button type="button" class="menu-item" role="option" id="command-scan" tabindex="-1" aria-selected="true"><span class="icon-play"></span>Scan this Mac</button>
    <button type="button" class="menu-item" role="option" id="command-last" tabindex="-1" aria-selected="false"><span class="icon-clock-counter-clockwise"></span>Show the last scan</button>
  </div>
  <p class="palette-status" role="status"></p>
  <div class="palette-keys" aria-hidden="true">
    <span><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd>Move</span>
    <span><kbd class="kbd">Enter</kbd>Run</span>
  </div>
</dialog>
```

Focus stays in the field. The row the arrow keys are on carries `aria-selected="true"` and takes the selection tint, and the field names it with `aria-activedescendant`. A row is any element with `role="option"`. One that acts by itself is a button or a link with `tabindex="-1"`, so Tab passes the list by.

With the theme's script, Down and Up move that mark through the rows on show and go round at each end. Enter in the field presses the marked row, and a press on a row closes the palette, unless the row is marked `data-keep-open`. The pointer marks the row it moves over. After the mark moves, the script fires `bruhs:select` on the `palette-list`, with the row as `detail.item`. `data-hotkey="k"` on the palette opens and closes it on Command K or Control K.

Add `data-filter` to the palette and the script filters it. Typing leaves the rows that hold every word typed, in their own words or in their `data-keywords`. A heading with no row left under it is hidden, and when no row is left, `palette-status` says "Nothing matches" and what was typed. Opening the palette empties the field and marks the first row. Without `data-filter` the rows are yours to draw: the script keeps one marked as they change, and leaves the field to you.

Without the script, leave `tabindex="-1"` off the rows, so that Tab reaches them.

Say what a row is with words, such as "Current" at its end, and not with a second tint: the tint is where the keys are.

The palette opens near the top of the window and is 34rem tall at most. Its list scrolls. On a phone it sits clear of the keyboard and its rows are 44px. The close button says Esc where there is a key for it and shows a cross under a finger, by the two utilities on what it holds.

Everything a palette offers must be reachable some other way as well.

### 10.28 Divided grid

```html
<ul role="list" class="grid grid-cols-3">
  <li class="p-6"><!-- first item: no left border --></li>
  <li class="p-6 [&:not(:nth-child(3n+1))]:border-l [&:not(:nth-child(3n+1))]:border-hairline"></li>
  <li class="p-6 [&:not(:nth-child(3n+1))]:border-l [&:not(:nth-child(3n+1))]:border-hairline"></li>
</ul>
```

Adjust dividers when the column count changes at a breakpoint.

---

## 11. Icons

Write an icon as one class on an empty element.

```html
<span class="icon-copy"></span>
```

The class comes with the theme. There is nothing to install and nothing to import. Find an icon at [design.bruhs.dev/icons](https://design.bruhs.dev/icons).

### Whose drawing

The 47 core icons are Bruhs' own drawings. They are the icons the Bruhs apps use, and section 18 lists them. Each is drawn at 16, 20 and 24 in one 1.5px stroke, with its straight edges on the pixel grid and its ends cut flat, so it stays sharp on a standard screen. A gap between two parts holds a whole pixel there.

Phosphor draws every other icon. The names are those of [Phosphor Icons](https://phosphoricons.com) 2.1.1, and all 1,512 work: `icon-magnifying-glass`, `icon-arrow-right`, `icon-x`. A core icon has the name Phosphor gives the same thing, so a name works whoever drew it.

### Sizes

| Class | Size | Phosphor's cut |
|-------|------|----------------|
| `icon-<name>` | 16px | Bold |
| `icon-<name>/20` | 20px | Regular |
| `icon-<name>/24` | 24px | Regular |

A drawing of Bruhs' own keeps its 1.5px stroke at all three sizes: the picture grows and the stroke does not. One of Phosphor's changes its cut with its size, so each size gets the weight drawn for it.

Use 16 in app interfaces and beside `text-body-sm`. Choose 20 for navigation and marketing pages. Reserve 24 for feature rows and empty states.

A size utility on the same element wins. `icon-copy size-3.5` is the 16px drawing at 14px.

### Fill

Add `-fill` for the solid cut, at any size: `icon-lock-fill`, `icon-lock-fill/24`. Use it for a selected state, beside the outline for the unselected one.

The lock's fill cut is Bruhs' own. Every other fill cut is Phosphor's, with Phosphor's round ends, so look at one beside its outline before you pair the two.

### Faces and fruits

Sixteen icons are Bruhs' alone. No other set has them.

| Icons | Classes |
|-------|---------|
| The Bruh's faces | `icon-bruh`, `icon-bruh-happy`, `icon-bruh-sad`, `icon-bruh-surprised`, `icon-bruh-wink`, `icon-bruh-asleep`, `icon-bruh-dead` |
| The fruits the colors are named for | `icon-lychee`, `icon-persimmon`, `icon-durian`, `icon-pandan`, `icon-blueberry`, `icon-mangosteen`, `icon-dragonfruit`, `icon-rambutan`, `icon-longan` |

They come in the three sizes and take the text's color, like any icon. They have no fill cut and no SF Symbol, and `@bruhs/theme/icons` does not carry them.

A face is a solid with the face cut out of it, so it holds at any size. For an empty state, write its largest drawing and give it a size.

```html
<span class="icon-bruh-asleep/24 size-10 text-fg-tertiary"></span>
```

### On a pseudo-element

An icon needs no element of its own. `before:icon-check` draws a check before an element's content. It takes a size and a color as any icon does, as in `before:size-3.5`.

### Color and alignment

An icon takes the color of the text around it. Set it with a text color, such as `text-fg-secondary` or `text-accent`.

Put an icon and its label in a flex row with `items-center`. An icon never shrinks there. In running text it sits on the middle of the line.

### Naming

An icon is an empty element, so a screen reader passes over it. The control around it carries the name: its visible label, or an `aria-label` when the icon stands alone.

### Buttons with only an icon

Use `btn btn-icon` with an `aria-label`. On touch screens, it adds an invisible 48px square touch target around the button.

```html
<button type="button" class="btn btn-ghost btn-icon" aria-label="Settings">
  <span class="icon-gear"></span>
</button>
```

### Rules

Write the class out whole. Tailwind reads your source as text, so a class put together in code from a name draws nothing. Choose between whole classes instead.

```tsx
<span className={locked ? "icon-lock" : "icon-lock-open"} />
```

Place icons directly in the layout. Skip decorative boxes and circles behind them.

Use no other icon set. `bruhs-theme-lint` reports an import of one. It also reports an icon class that names no icon, and a fill cut asked of a face or a fruit. Either would otherwise draw nothing and say nothing.

`icon-` is the theme's prefix. Give a class of your own another name: one called `icon-list` would draw the list, and one called `icon-bruh` the Bruh's face.

In forced colors an icon takes the color the system gives the text around it, whatever color class it carries. It prints in its own color.

### On a canvas

`@bruhs/theme/icons` exports the drawings of the 47 core icons, the ones in section 18's table. Use it for a canvas, or for an SVG you build yourself.

```ts
import { icon, lock } from "@bruhs/theme/icons";

const { box, paths } = icon(lock, { fill: true });
context.scale(size / box, size / box);
for (const d of paths) context.fill(new Path2D(d));
```

`icon()` takes `size` (16, 20 or 24) and `fill`. `box` is the width of the grid the paths are drawn on. Import each icon by name, and a bundler carries those and no others.

### Compiled CSS

`dist/bruhs.css` holds the core icons, the faces and the fruits at 16, 20 and 24, without the fill cut. For a fill cut or any other icon, use the Tailwind setup.

---

## 12. Global document setup

The theme sets font smoothing on `<html>` and turns off faked italics there. It sets the `canvas` and `fg` roles on `<body>`. The roles set `color-scheme`: dark unless the page opts in to light. See Appearance in section 3.

Monaspace Neon is the default `font-sans` and `font-mono` family. Every `:focus-visible` element gets a 2px outline in the `accent` role at a 2px offset.

Start with this document structure.

```html
<html lang="en">
  <body>
    <main class="isolate min-h-dvh">
      <!-- app -->
    </main>
  </body>
</html>
```

Use `isolate` on the main container to keep its stacking context separate from portalled elements. Use `min-h-dvh` for full viewport height.

Keep the default body colors and focus ring. Override the focus color when it carries meaning, as `btn-danger` does with the critical status color.

---

## 13. Accessibility

Give every form control a `name` and an accessible label. Connect a `<label>` through `for` and `id`, or use `aria-label`.

Set an explicit `type` on every button. Use `submit` to submit a form and `button` for other actions.

Add `role="list"` to `<ul>` and `<ol>` elements styled as flex or grid layouts. Safari can remove their list role when markers are hidden.

Keep touch targets at least 44px square. The theme's controls size themselves for a finger: see Under a finger in section 9. Give a control of your own its size with `pointer-coarse:min-h-11`.

Keep a visible focus ring. Replace it before removing the default outline. Use `-outline-offset-1` on text fields to keep the ring inside.

Leave a gap between a field and its button, or place the button inside the field.

On a row that can be hovered or selected, use secondary text at most. The token check holds tertiary text to 4.5:1 on resting surfaces and in fields, not on highlighted rows.

Say a state in words or a symbol as well as in color or tone. Forced colors replace both. See Forced colors in section 3.

---

## 14. Required design rules

Use tone and `inset-ring` for depth. Bruhs omits Tailwind's drop shadows from `shadow-xs` through `shadow-2xl`.

Use fruit radius names. Default classes such as `rounded-sm` and `rounded-full` aren't part of Bruhs.

Use `longan-950` for the canvas and rambutan for foreground details. Keep pure black and the gray, slate, zinc and neutral scales out of the palette. In an app that supports light, reach them through roles.

Let `.text-*` roles set their fonts. Use `font-semibold` or `font-medium` for emphasis instead of `font-bold`.

Use icons at 16, 20 or 24 and place them directly in the layout. A size between those goes on the 16px drawing, as in `icon-copy size-3.5`.

Keep body text at least `text-sm` on screens wider than `sm:`. Use `text-base` on mobile. Reserve `text-xs` for labels and annotations.

Match a solid primary button's ring to its fill. Use one filled primary button per page or dialog.

---

## 15. Opacity conventions

A tone is the soft tint of a fruit, with its text and its ring, in every appearance. Reach for one first: `tone-pandan` with `bg-(--tone-soft)`, or a `badge`. See Tones in section 3.

In a dark-only app, the same tint can be written with opacity modifiers on the scale:

| Pattern | Use for |
|---------|---------|
| `-500/15` | A soft background for a shape of your own, such as a tinted panel |
| `-400/20` | Soft ring pairing for `-500/15` backgrounds |
| `-400/30` | Outline ring on a transparent background |
| `--ring-5`, `--ring-10`, `--ring-15`, `--ring-20` | Ring strengths on surfaces, in any appearance |
| `white/5`, `white/10`, `white/15`, `white/20` | Elevation rings in a dark-only app |
| `bg-scrim` | Modal / drawer scrim |

---

## 16. Focus and states

Keep the theme's keyboard focus ring. Change its color or offset when needed, as in `focus-visible:outline-lychee-400`.

The `input` class keeps focus inside the field, and `select` does on its wrapper. For a custom field, add `focus-visible:-outline-offset-1`.

On hover, strengthen an elevated surface's ring by one step. For example, change `--ring-5` to `--ring-10`. Lighten the background if needed.

A row has two fills. `bg-fill-hover` is where the pointer or the arrow keys are. `bg-selection` is the choice made. `menu-item` draws both from its attributes: see section 10.5.

The `btn` classes carry their own pressed state. For a custom filled control, darken the fill by less than a full step: the accent's label on `bg-persimmon-600` is 4.22:1. Use `active:scale-[0.98]` for subtle size feedback.

Use `opacity-60` and `cursor-not-allowed` for disabled styles. Apply the `disabled:` variant to interactive children.

---

## 17. Writing

Lead with the point. Use the fewest words that keep the meaning.

Write short, complete sentences. Keep one idea per paragraph. Use fragments for labels when the action or meaning is clear.

Use sentence case in the interface, including chat messages and placeholders. Use lowercase for conversational replies outside the product. Preserve the case of product names and code identifiers.

Write instructions as short paragraphs. Use a table when readers need to compare values. Keep bullet points and dash punctuation out of UI copy. Preserve dashes required by code or URLs.

Name the action on each button. Say what failed and what to do next in errors.

Cut filler and repeated claims. Split packed sentences instead of joining more clauses.

Use `tabular-nums` for numbers that change. Add thousands separators, as in `1,284`.

---

## 18. Native apps

Native apps keep the system's controls and use Bruhs for their surfaces and content. Window buttons, toolbar items, search fields, menus, alerts and form controls stay standard AppKit and SwiftUI, in the system font. Bruhs sets what they sit on and what they show: the canvas and panel tones, colors, data type, radii and motion. Pith, in `apps/storage/native`, is the reference Mac app. A React Native app takes the tokens: see React Native below.

### The Swift package

`packages/swift` is `BruhsTheme`, a Swift package with the tokens and the pieces every Mac app shares. Add it by path, with its product in the app's target:

```swift
dependencies: [.package(path: "../../packages/swift")],
// in the app's target
dependencies: [.product(name: "BruhsTheme", package: "swift")],
```

At launch, register the theme's Monaspace files from the folder the app ships them in. An app with its own Bigger and Smaller Text sets `BruhsType.scale` to it, and every type role follows.

```swift
import BruhsTheme

BruhsFonts.register(folder: Bundle.main.resourceURL?.appendingPathComponent("fonts"))
BruhsType.scale = { TextSize.shared.size($0) }
```

| Piece | Use for |
|---|---|
| `BruhsColor`, `BruhsNSColor`, `BruhsPalette`, `BruhsRadius`, `BruhsMotion`, `BruhsSymbol` | The tokens below |
| `BruhsFonts` | Registering Monaspace. Without the files, data falls back to the system's monospaced font |
| `BruhsType` | The type roles: Monaspace for data, the system font for words |
| `BruhsBadge` | A kind, a version or a count, in the web theme's soft neutral badge |
| `.bruhsSoft`, `.bruhsGhost`, `.bruhsSoftDanger` | Button tones for content. Toolbars and menus keep standard buttons |
| `bruhsWell()` | A recessed surface: one tone step and a hairline |
| `BruhsSidePanel` | A card of details beside the content, which the user resizes and closes |
| `BruhsScroller`, `bruhsScrollers()` | Scroll bars in the web theme's style |
| `BruhsSkeleton` | A placeholder shaped like the content, for a wait of unknown length |

SwiftPM reads a package from a repository's root, so an app in another repository can't depend on this one by URL. Pith re-exports it from one file, so its other files need no import:

```swift
@_exported import BruhsTheme
```

### Tokens

The package holds the generated tokens. An app without the package generates its own file from the theme instead of copying values. Run the same command with `--check` in CI; it fails when the file has drifted from the CSS. The command runs the same from a checkout and from an installed package.

```sh
bruhs-theme-swift Sources/App/Theme/BruhsTokens.swift
bruhs-theme-swift Sources/App/Theme/BruhsTokens.swift --check
```

| Type | Holds |
|---|---|
| `BruhsColor` | The semantic roles in `src/lib/semantic.ts`, resolved for dark, light and Increase Contrast. They include raised surfaces, fills and control states |
| `BruhsNSColor` | The same roles as `NSColor`, for window backgrounds and AppKit drawing |
| `BruhsPalette` | Every color token as a Display P3 `NSColor` |
| `BruhsRadius` | The fruit radius scale in points |
| `BruhsMotion` | The duration scale, with standard, entrance and exit animations |
| `BruhsSymbol` | The SF Symbol for each core icon |

Use `BruhsColor` roles for surfaces, text, hairlines, wells, accents, selection and status. Use `BruhsPalette` only for data, such as chart series or file kinds.

Change a role in `semantic.ts`, not in Swift. `scripts/verify-tokens.mjs` checks that every token fits Display P3 and that every pair in `contrastChecks` keeps its contrast on every surface, in all four appearances.

### Rules

Follow the system appearance. The roles already resolve for light, dark and Increase Contrast, so don't force dark mode.

Paint windows and panels with `canvas`, under the toolbar too: set the window's `backgroundColor` to `BruhsNSColor.canvas`, set `titlebarAppearsTransparent` so macOS doesn't paint its gray band behind the toolbar, and keep content views transparent. Show a side panel of details only while something is selected. Make it a card on `surface`, with `lychee` corners and a hairline ring, inset 12 pt from the window's edges and from the toolbar so toolbar items never sit on it. Avoid SwiftUI's `.inspector`: macOS 26 draws it as a glass panel joined to the window's edge, with one rounded corner that shows as a notch against the canvas. `BruhsSidePanel` is a replacement that the user can resize and close. A menu bar popover takes the canvas edge to edge: turn on `hasFullSizeContent` so its arrow is part of the content, and size the popover to the panel plus the safe-area insets it reports.

Tint SwiftUI controls with `.tint(BruhsColor.accent)` at each window's root. The user's accent color still marks focus and menus.

Draw scroll bars as the web theme does: a thin, rounded thumb in the `scrollbar` role, on no track. `BruhsScroller` does this and keeps AppKit's overlay fading and paging. Install it on AppKit scroll views, and add `.bruhsScrollers()` inside SwiftUI scroll views.

Set data in Monaspace: readouts, figures, sizes, paths and times. Keep labels, buttons and sentences in the system font. Register the bundled fonts at launch with `BruhsFonts.register(folder:)` and check them in a smoke test.

Use the Bruhs accent for selection, the primary action and highlights in content, not the system accent color. Show status with `statusNormal`, `statusWarning` and `statusCritical`, always alongside a symbol or words.

Keep shadows out of content. The system draws window and popover shadows; content uses tone and hairlines, as on the web.

Don't animate live data. Values and charts update in place. Use `BruhsMotion` for changes of state, such as entering or leaving a selected range.

Put a window's title and subtitle in its title bar or toolbar. Mac windows don't use large titles inside their content.

Set text in `BruhsType` styles rather than system text styles or fixed sizes. Add a style to the scale when a view needs one.

Keep bullets, middle dots and dashes out of UI text, both between figures and in place of a missing value. Lay the parts out as elements instead. Pith's `LabeledFigure` names a figure, as in "Peak 40%", and `BruhsBadge` holds a process kind, version or count. Write ranges with "to". Leave a figure the app can't read empty and say why once per row; Pith puts a lock after the name of a process macOS protects.

Count storage in decimal units, as Finder does (995 GB), and memory in binary units, as Activity Monitor does. Pith's `formatBytes` and `formatMemory` hold the two rules.

Keep text at 4.5:1 or more on every surface role, tertiary text included: the HIG asks it of text under 18 pt, which is nearly all of a Mac app's text.

Use `BruhsPalette` hues for data only. The one exception is the disk map: its eight file kinds need eight hues that tell apart at a glance, so they use the whole fruit palette, the accent's and status colors' hues included. Where a kind shares the accent's hue, the selected block gets a ring of its label ink inside the accent.

`bruhs-theme-lint-native <folder>` fails on the system accent, system colors, large titles, text outside `BruhsType`, an indeterminate spinner, and bullets, middle dots and dashes in UI text, whether written as characters or as escapes. Run it on the app's sources in its `check`. An app with rules of its own imports the theme's from `@bruhs/theme/lint-native` and adds them, as Pith's `scripts/lint-native.mjs` does for its System Settings opener and its disk model.

### Symbols

Use SF Symbols in native views. Each core icon has a symbol that matches it. The faces and the fruits have none. `bruhs-theme-swift` writes them into the same file as `BruhsSymbol`, under the name the class takes on the web.

```swift
Image(systemName: BruhsSymbol.magnifyingGlass)
```

| Class | SF Symbol |
|-------|-----------|
| `icon-archive` | `archivebox` |
| `icon-arrow-down` | `arrow.down` |
| `icon-arrow-elbow-left-up` | `arrow.turn.left.up` |
| `icon-arrow-left` | `arrow.left` |
| `icon-arrow-right` | `arrow.right` |
| `icon-arrow-up` | `arrow.up` |
| `icon-arrow-up-right` | `arrow.up.right` |
| `icon-binary` | `memorychip` |
| `icon-caret-down` | `chevron.down` |
| `icon-caret-right` | `chevron.right` |
| `icon-caret-up-down` | `chevron.up.chevron.down` |
| `icon-check` | `checkmark` |
| `icon-circle-half` | `circle.lefthalf.filled` |
| `icon-clock-counter-clockwise` | `clock.arrow.circlepath` |
| `icon-code` | `chevron.left.forwardslash.chevron.right` |
| `icon-copy` | `square.on.square` |
| `icon-dots-three` | `ellipsis` |
| `icon-file-text` | `doc.text` |
| `icon-film-strip` | `film` |
| `icon-funnel-simple` | `line.3.horizontal.decrease` |
| `icon-gear` | `gearshape` |
| `icon-hard-drive` | `internaldrive` |
| `icon-hash` | `number` |
| `icon-image` | `photo` |
| `icon-info` | `info.circle` |
| `icon-key` | `key` |
| `icon-keyboard` | `keyboard` |
| `icon-leaf` | `leaf` |
| `icon-link-simple` | `link` |
| `icon-list` | `list.bullet` |
| `icon-lock` | `lock` |
| `icon-lock-open` | `lock.open` |
| `icon-magnifying-glass` | `magnifyingglass` |
| `icon-monitor` | `display` |
| `icon-moon` | `moon` |
| `icon-music-notes` | `music.note` |
| `icon-pause` | `pause` |
| `icon-play` | `play` |
| `icon-pulse` | `waveform.path.ecg` |
| `icon-question` | `questionmark` |
| `icon-shield-warning` | `exclamationmark.shield` |
| `icon-sun` | `sun.max` |
| `icon-text-aa` | `textformat.size` |
| `icon-trash` | `trash` |
| `icon-warning` | `exclamationmark.triangle` |
| `icon-warning-circle` | `exclamationmark.circle` |
| `icon-x` | `xmark` |

### React Native

Generate the tokens into a React Native app as one module, and check it in CI. It imports nothing, so Metro has nothing to transform.

```sh
bruhs-theme-tokens react-native src/theme/bruhs.ts
bruhs-theme-tokens react-native src/theme/bruhs.ts --check
```

| Export | Holds |
|---|---|
| `palette` | Every color as sRGB hex |
| `roles` | The public roles in `dark`, `light`, `darkContrast` and `lightContrast`. A role drawn at an alpha is an `rgba()` color, over whatever is under it |
| `radius` | The fruit radii in points |
| `motion` | `duration` in milliseconds, and each `ease` as the four numbers of its cubic Bézier curve |
| `fonts` | A name for each Monaspace family. Load the family's font under that name and use the name as a `fontFamily` |

```tsx
import { useColorScheme, View } from "react-native";
import { radius, roles } from "./theme/bruhs";

const colors = roles[useColorScheme() === "light" ? "light" : "dark"];
<View style={{ backgroundColor: colors.surfaceCard, borderRadius: radius.lychee }} />
```

The package ships Monaspace as web fonts, which a native app can't load. Take Monaspace's own OTF or TTF files from its release and load them under the names in `fonts`. Load the static weights you use: React Native draws the weights of a variable font unreliably.

Take the `darkContrast` or `lightContrast` roles while the system's Increase Contrast setting is on. `bruhs-theme-tokens palette-ts <file>` writes the palette alone, for an app with a look of its own that takes only the colors, as Outside does.

---

## 19. Dither

Dither is the brand texture: the Bruh and small indicators drawn in dots. The Bruh is a halftone on a hex grid: every dot is sized by the light on a sphere (dot area tracks brightness) and shrinks a little toward the rim, so the outline stays round and the face reads as a lit ball. Its eyes are holes and its mouth is one row of red. The level meter is one braille cell, two columns by four rows.

### Pieces

| Piece | Where it lives | Use for |
|---|---|---|
| `bruhDots()`, `drawDots()` | `@bruhs/theme/dither` | A dot Bruh on a canvas. It reads `bruhGeometry`, so it always matches the logo, and fits its dot grid to the size so the eye and mouth lines land exactly where the logo has them (`gridFor()`) |
| `lookX`, `lookY` | `bruhDots()` face options | Turning the head in 3D: the features ride the sphere and the ball leans the way it looks |
| `meterDots()` + `.braille-meter` | dither module + component class | A live level, such as microphone input, as one braille cell |
| `.dither-rule` | component class | A dotted divider between sections of a brand page |

```ts
import { bruhDots, drawDots } from "@bruhs/theme/dither";

const dots = bruhDots(width, height, { cx: width / 2, cy: height / 2, r: width * 0.42 });
drawDots(ctx, width, height, dots, { face: base, mouth }); // resolved bruh-base, bruh-mouth
```

```html
<span class="braille-meter" role="meter" aria-label="Microphone" aria-valuenow="0.4" aria-valuemin="0" aria-valuemax="1">
  <i></i><i></i><i data-lit></i><i data-lit></i>  <!-- left column, top to bottom -->
  <i></i><i></i><i></i><i data-lit></i>            <!-- right column -->
</span>
```

### Page transitions

Brand sites can dissolve between pages through a dot screen with cross-document view transitions. CSS only: the next page grows in through four interleaved dot layers in 2×2 Bayer order, about 300ms in all.

```css
@view-transition { navigation: auto; }
@property --dot-a { syntax: "<length>"; inherits: false; initial-value: 0px; }
/* …--dot-b, --dot-c and --dot-d the same */
::view-transition-old(root) { animation: none; }
::view-transition-new(root) {
  mask-image: radial-gradient(circle, #000 var(--dot-a), transparent calc(var(--dot-a) + .5px)) /* , …b, c, d */;
  mask-size: 16px 16px;
  mask-position: 0 0, 8px 8px, 8px 0, 0 8px;
  animation: dot-a 200ms var(--ease-entrance) both, dot-b 200ms var(--ease-entrance) 33ms both /* , … */;
}
@keyframes dot-a { to { --dot-a: 6px; } } /* 6px covers an 8px cell's corners */
@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }
```

bruhs.ai is the reference: `bruhs-site/src/styles/site.css` in bruhs-ai.

### Rules

Keep dither for brand moments: landing pages, about and update screens, onboarding, and live indicators such as a recording meter. Leave it out of dense app chrome, lists and anything typed or navigated by keyboard.

Never make an action wait for a dither effect. Show the new state at once and let the dots resolve over it, under 300ms, or skip the effect.

Draw a Bruh static by default. A reveal or a face that follows the pointer is for a page's first view, once.

Remove dither motion for `prefers-reduced-motion`: draw the finished dots and navigate without a transition.

Keep the mascot's own colors for a dot Bruh (`bruh-base` and `bruh-mouth`). Rules and unlit meter dots take the dot role, which the classes set: `longan-700` in dark and `longan-300` in light. Use the meter's fruit colors to tell its two inputs apart, and say what each column is in its label.

Treat a dot Bruh as decoration. Hide its canvas from assistive technology, and keep the words that matter in text.

---

## 20. Brand assets

The Bruh is the brand: a yellow face with slit eyes and a flat mouth, in three expressions, `left`, `original` and `right`. `@bruhs/theme/brand` draws it from `bruhGeometry` and the tokens, and `bruhs-theme-brand` writes it into an app as files.

### Pieces

| Piece | Where it lives | Use for |
|---|---|---|
| `bruhSvg()` | `@bruhs/theme/brand` | The Bruh as an SVG, in an expression, a cut and a palette |
| `bruhFeatures()` | `@bruhs/theme/brand` | Its eyes and mouth at any centre and size, for art that draws its own body, as Pith's lemon slice does |
| `appIconSvg()`, `webManifest()`, `icoOf()` | `@bruhs/theme/brand` | An app icon, a web manifest and an ICO file |
| `cardSvg()`, `renderCard()` | `@bruhs/theme/brand/card` | A 1200 by 630 card for a shared link. Needs `satori` and `@resvg/resvg-js` |
| `bruhs-theme-brand` | command | Every file an app needs, written and checked |

The logo has two cuts. The large cut is the logo as drawn. At 64px and under, its eyes and mouth are under a pixel tall, so draw the small cut there: its features are twice as tall and its eyes a little wider.

```ts
import { bruhSvg } from "@bruhs/theme/brand";

const favicon = bruhSvg({ cut: "small" });
const glance = bruhSvg({ variant: "right" });
```

### Files for an app

Run `bruhs-theme-brand` with the app's public folder and its name. Keep it as a script, and run that script with `--check` in your `check` script, so the files can't drift from the tokens. Writing needs `@resvg/resvg-js`. Checking needs nothing.

```json
"brand": "bruhs-theme-brand public --name Domains",
"check": "biome check . && pnpm run brand --check"
```

| File | What it is |
|---|---|
| `favicon.svg` | The small cut, for a browser tab |
| `favicon.ico` | The small cut at 32px, for browsers and feed readers that take no SVG |
| `apple-touch-icon.png` | The app icon at 180px, for a phone's home screen |
| `icon-192.png`, `icon-512.png` | The app icon for the manifest, for any use and for a mask |
| `manifest.webmanifest` | The app's name, its icons and the ground around them |

The manifest names no start page and no display mode, so it gives a home-screen shortcut its icon and name, and no browser offers to install the app. An app that is meant to be installed adds `start_url` and `display` itself.

The app icon is the Bruh on the darkest longan, 62.5% of its width, so a phone that cuts it to a circle or a rounded square leaves the face whole. `--logos` adds each expression under `bruhs/`, as `original.svg` and `original-small.svg`. `--card "A line."` adds `card.png`, a card with the app's name and that line.

Link the files in this order. Give the ICO its size: without it, Chrome takes the ICO over the SVG.

```html
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.webmanifest" />
```

Pith's lemon slice and Outside's pixel Bruh are drawn by their apps' own scripts. Pith's draws its face with `bruhFeatures()`.

### Rules

Keep clear space around the Bruh of a quarter of its width, free of words and edges.

Draw it no smaller than 16px. At 64px and under, draw the small cut.

Use the Classic palette, or one of the eight on the Logo page, with the eyes and mouth that palette gives.

Never stretch, turn, crop, outline or shadow the Bruh. Never put its face on another body: Pith's lemon slice is the one exception.

On a photo or a busy background, set the Bruh on the darkest longan, as the app icon does.

Give a Bruh that is a link the name of where it goes. Hide one that is decoration from assistive technology.

---

## 21. The script

`@bruhs/theme/script` is one file with no dependencies, and it is optional: nothing in the stylesheet needs it. A page loads it once. It listens on `document`, so it works on markup that arrives later and goes on working when a router swaps the page.

It acts on the markup the table below names, wherever that is on the page: any tab list, menu or list, by its role, and whatever carries one of its attributes. On a page with none of that, loading it changes nothing. To keep it off something another library runs, such as a menu of that library's own, put `data-bruhs="off"` on that element or on one around it.

### 21.1 What it does

| It does | For |
|---|---|
| Chooses a tab on a press or an arrow key, and shows its panel | `[role="tablist"]` |
| Moves focus with Up, Down, Home and End, and jumps to a row by its first letter | `[role="menu"]` and `[role="listbox"]` |
| Places a popover menu under its button, where the browser can't | `[popover]` that carries `popover`, opened by `popovertarget` |
| Filters a palette's rows by what is typed, hides a group with nothing left, and says when nothing matches | `dialog.palette[data-filter]`. A row's own words and its `data-keywords` are searched. |
| Moves through a palette with Up and Down, presses the marked row on Enter, and marks the row under the pointer | `dialog.palette`. A row marked `data-keep-open` leaves it open. |
| Opens and closes a palette on Command K or Control K | `dialog.palette[data-hotkey="k"]` |
| Closes a dialog on a press outside it, where the browser doesn't | `dialog[closedby="any"]` |
| Shows a checkbox as partly chosen | `input[data-indeterminate]` |
| Makes a toast, and queues it | `toast()` |
| Waits for something to leave | `leave()` |

The two functions are an app's to call:

```js
import { leave, toast } from "@bruhs/theme/script";

const sent = toast("Message deleted", { icon: "icon-trash", action: { label: "Undo", run: restore } });
sent.dismiss();

toast("Couldn't save the scan", { tone: "tone-critical", icon: "icon-warning-circle" });

await leave(row);
row.remove();
```

`toast()` is section 10.26. `leave()` sets `data-leaving` on an element and waits for its animations to end, and no longer than they last. With nothing to play, as for someone who asked for reduced motion, it is over at once.

The script keeps its state in the page. It reads and writes attributes: `aria-selected`, `aria-activedescendant`, `tabindex`, `hidden` and `data-leaving`. It also gives a palette's row an `id` when it has none, makes a `toaster` a popover, and writes inline styles on a popover it places and on a toast it moves. After it changes a choice it fires `bruhs:select` on the tab list or on the palette's list, with the chosen item as `detail.item`.

It works beside a framework, because it never renders. A framework that owns a choice handles the press itself and renders the same attributes the script would have written, which the script then leaves alone. To refuse a press, call `preventDefault()` on it. The script never draws a component, holds an app's data, fetches, or styles anything.

### 21.2 How to load it

In an app with a bundler, import it once, anywhere that runs in the browser:

```js
import "@bruhs/theme/script";
```

A page on the compiled stylesheet loads the same module as one file:

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@bruhs/theme/dist/bruhs.js"></script>
```

There is no global. A page with no build calls `toast()` from a module of its own that imports the same file:

```html
<script type="module">
  import { toast } from "https://cdn.jsdelivr.net/npm/@bruhs/theme/dist/bruhs.js";

  toast("Link copied");
</script>
```

It is plain JavaScript with its types beside it, so nothing has to compile it. Importing it on a server does nothing, and importing it twice adds its listeners once. `dist/bruhs.js` is held to 6 KB compressed.

### 21.3 The keys

| In | Keys | What they do |
|---|---|---|
| Tabs | Left, Right, Home, End | Choose the tab before, the tab after, the first or the last, and move focus to it. Left and Right go round at each end, and change places in a list that reads right to left. A tab that can't be chosen is passed over. |
| A menu or a list | Down, Up, Home, End, a letter | Move focus among the rows that can be used. A letter goes to the next row that starts with it. From a field inside the menu, Down and Up go to the rows and every other key types. |
| A command palette | Down, Up, Enter, Command K or Control K | Down and Up move the mark and go round at each end. Enter in the field presses the marked row. Command K or Control K opens and closes a palette that carries `data-hotkey="k"`. |
| Toasts | F8 | Moves focus to the newest toast's button, or to the toasts' corner when no toast has one. |

Escape closes a menu, a dialog and a palette, and gives focus back to what opened it. That is the browser's own doing, as Enter and Space on a button are.

### 21.4 Without it

| Piece | Without the script |
|---|---|
| Every class that is not below | Whole. It never uses the script. |
| A partly chosen checkbox | Shows unchecked, unless the app sets `indeterminate` itself |
| Tabs | Every panel shows, if `hidden` was left off. Tabs that are pages are whole. |
| A menu on `[popover]` | Opens, closes on Escape or a press outside, and gives focus back. Tab moves through its rows, where the arrows would. Where the browser can't place it, it opens in the middle of the window. |
| A dialog with `closedby="any"` | Closes on a press outside it where the browser does that itself, and on Escape and its own buttons everywhere |
| Toast | None can be made. One written into the page shows, and stays. |
| Command palette | Opens when the app calls `showModal()`. The arrows and Enter do nothing, and nothing is filtered. Its rows are out of the keyboard's reach while they carry `tabindex="-1"`: leave that off and Tab moves through them. Every command must also be reachable some other way, which it should be anyway. |

---

## 22. When in doubt

Start with whitespace. Add a divider or surface only when the content needs more separation.

Build new patterns from the existing tokens. Use the classes in section 10 across frameworks.

---

Bruhs is a personal design system by [bnle.me](https://bnle.me). This guide takes precedence over older documentation.
