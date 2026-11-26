# Fonts and icons

**Status:** Approved by Bryant on 2026-11-25. He took the pick on both choices below · **Updated:** 2026-11-25 · Project 3 of [Bruhs: a complete design system](2026-11-24-bruhs-complete-system-design.md)

Finish the type and give Bruhs icons. Text keeps its place while Monaspace loads, italics are the font's own, and long text has one style. An icon becomes one class in any app, one path for a canvas, and one symbol name on the Mac.

Two sheets show it, built with the real theme: [type.html](2026-11-25-fonts-and-icons/type.html) and [icons.html](2026-11-25-fonts-and-icons/icons.html). Open them from a checkout, since they load the package's own fonts.

## The two choices that were Bryant's

| Choice | The pick | The other way |
|---|---|---|
| Which Monaspace | Keep today's files for what they cover, and add the new release only for the characters they lack | Swap the new release in whole: four times the bytes on every page, and every label 1px lower |
| Bruhs' own icons | Go on from the trial sheet to the whole core list, one icon at a time | Stop at the Bruh's faces and the nine fruits, and use Phosphor for everything else |

He answered "go?" to an offer of "go" for the pick on both, so the build keeps today's Monaspace files and adds the new release for the rest, and it draws the whole core list. The sections "If the answer is no" and the other way in each row stay here as the record of what was turned down.

The calls Claude made are listed at the end.

## What changes, and for whom

| Who | What they see |
|---|---|
| Someone reading Greek, Russian or Vietnamese, or a file tree | Those characters in Monaspace. Today the system's font steps in for them. |
| Someone on a slow connection | Text that doesn't break again when Monaspace lands. The stand-in font has Monaspace's width. |
| Someone reading emphasis | A real italic: the font's own 11 degree slant and the letter shapes drawn for it. Today the browser leans the upright letters over. |
| Someone writing code samples | Classes that turn on the font's joined symbols, set by set. |
| Someone writing a guide or a chat answer | One class, `prose`, in two sizes. |
| Someone building a screen | `<span class="icon-copy"></span>`. No script, no file, no import. It takes the color of the text. |
| Someone drawing on a canvas | Each icon's path data from the package. |
| Someone building a Mac app | The SF Symbol that matches each core icon. |
| Someone looking an icon up | A browser of every icon on the site, in search like everything else. |

## Not in this project

- The Bruh's faces in full color. These are one-color icons. The colored mascot is project 5.
- File type logos in `apps/ai`. They are many-colored pictures from another set and stay on Iconify.
- A font for Chinese, Japanese or Korean. The system's font keeps those.
- Fonts or icons in Outside. It keeps its pixel look.
- Native text in Pith. Its SwiftUI text keeps today's files and names.
- New components. Project 4.

## What would make this a failure

- A label, a line break or a baseline moves in any app for text that today's fonts already cover.
- A Monaspace file is cut down or changed and still carries the name. Its license forbids that.
- An icon vanishes in forced colors or in print.
- An app's page gets heavier for icons it doesn't use.
- Pith finds the wrong font by name, or its disk map loses a glyph.
- A Bruhs icon ships that reads worse than the Phosphor one it replaced.

## Fonts

### Which Monaspace

The package bundles Monaspace 1.101. The current release is 1.400, from 28 March 2026.

| | 1.101 | 1.400 |
|---|---|---|
| Characters | 487 | 2,460 |
| One family, WOFF2 | 110 to 235 KB | 445 to 796 KB |
| A page that uses three families | 385 KB | 1,496 KB |
| Height above and below the line | 1565 and 435 of 2000 | 1890 and 400 of 2000 |
| Width of a character | 0.62em | 0.62em |

1.400 holds everything 1.101 does, bar one character in Krypton. It adds Greek, Cyrillic, the rest of Vietnamese, arrows, math, box lines and blocks, and more options for the Latin letters.

The new heights are the catch. Swapped in whole, every label in every app sits 1px lower, and Safari has no way to correct that from CSS. Pith also looks its fonts up by names that changed.

So the package keeps both. Today's five files stay as they are and stay first. The five 1.400 files go in `fonts/extended/`, declared after them under the same family names, each with a `unicode-range` of the characters 1.101 lacks. A browser fetches an extended file only when a page shows such a character in that family.

The range is in [extended-ranges.json](2026-11-25-fonts-and-icons/extended-ranges.json), one list for each family: 351 ranges and 3.9 KB of CSS. Four families share a list and Krypton's differs by one character. Two rules shape it.

- **It is exact.** A range covers only characters the extended file has. An earlier draft joined ranges across small gaps to save CSS. That swept in the Command key sign, which neither release has and the site's header shows on every page, so every page would have fetched 540 KB for nothing.
- **It leaves out the 80 characters that can be emoji.** 44 are emoji by default, such as the star and the padlock. 1.400 has one-color drawings of them, and a browser would use those in place of the emoji. The other 36 are text until a variation selector follows them, such as the warning sign and the information sign. The design Bryant approved kept those 36 in. The review of the build then measured what that costs: written with its selector, as an emoji keyboard and a chat answer write it, such a sign makes Chrome fetch the extended file and draw the system's emoji all the same. They are left out too, so a bare warning sign is drawn by the system's font, as it is today.

This was rendered and compared, in Chrome, Firefox and Safari where it could differ.

| Checked | Result |
|---|---|
| Latin text, the key sign and the arrows 1.101 has, today against the mix | Pixel for pixel the same, and no extended file fetched |
| A file tree, Greek and Russian in Neon | Neon's extended file fetched, and no other |
| Emoji, with the 44 that are emoji by default left out | Each draws in color or in one color exactly as it does today, in all three engines |
| A warning sign written with its selector, with only those 44 left out | Chrome fetches the extended file and draws the system's emoji. Found in review, after sign-off |
| The same, with all 80 left out | No extended file fetched, and the emoji keeps its color, in Chrome |
| Emoji, with nothing left out | The star and the padlock turn to one color, in all three engines |

No app's own text shows a character in the range today. So no page fetches an extended file until its content calls for one: a chat answer, a file name, a sample.

The files are the release's own, byte for byte. Their checksums are in [font-checksums.json](2026-11-25-fonts-and-icons/font-checksums.json), and a test holds the package to them. No file is cut down, merged or changed. Monaspace's license reserves the name for unmodified files, and cutting a font down counts as modifying it.

Pith registers every file named `Monaspace*.woff2` in the top of its fonts folder and does not look in folders inside it. The extended files stay out of Pith's bundle in this project. Nothing about Pith's type changes.

### The stand-in font

Monaspace is 3% wider than Menlo, so a paragraph that fits before the font loads can break again after. The fix is a stand-in with Monaspace's measurements.

For each common system font, the theme declares a face that points at the local font and resizes it: `size-adjust` so a character is 0.62em wide, and `ascent-override`, `descent-override` and `line-gap-override` so the line is as tall. The stack becomes Monaspace, then these faces, then `ui-monospace`, then `monospace`.

For Menlo the numbers are `size-adjust: 102.98%`, `ascent-override: 75.99%`, `descent-override: 21.12%`, `line-gap-override: 19.42%`. The overrides are Monaspace's own heights divided by the size adjustment, since the browser scales them with it.

| Measured with these numbers | Width of 81 characters | Baseline |
|---|---|---|
| Monaspace Neon | 652.86px | 13px down |
| Menlo, as today | 633.97px | 14px down |
| Menlo, fitted, in Chrome and Firefox | 652.50px | 13px down |
| Menlo, fitted, in Safari | 652.85px | 14px down |

Safari takes the width and ignores the heights. There the text keeps its line breaks and shifts 1px up when Monaspace lands. That is the best CSS can do in Safari today.

`local()` needs a font's full name. `local("Menlo")` matches nothing in Chrome. `local("Menlo Regular")` and `local("Menlo-Regular")` do.

One set of faces serves all five families, since they share every measurement.

### Italics

All five families have a slant axis, 0 to 11 degrees. Nothing uses it. `font-style: italic` gets a slant the browser fakes from the upright letters, 14 degrees.

The programme said to declare the axis on the font. That was measured in the three engines and does not work.

| Asked for | Chrome | Firefox | Safari |
|---|---|---|---|
| As today | Faked, 14° | Faked, 14° | Faked, 14° |
| Range of 0 to 11° declared, `italic` | Both at once, 24° | Real, 11° | Faked, 14° |
| Range of 0 to 14° declared, `italic` | Real, 11° | Real, 11° | Upright |
| Range declared, `oblique 11deg` | Real, 11° | Real, 11° | Upright |
| Slant set on the element, faking turned off | Real, 11° | Real, 11° | Real, 11° |

So the theme sets the slant where italics are asked for, and leaves `@font-face` as it is.

- `html` gets `font-synthesis-style: none`. Nothing is ever leaned over by the browser.
- `em`, `i`, `cite`, `dfn`, `var` and `address` get `font-variation-settings: "slnt" -11`.
- The `italic` utility gets the same, and `not-italic` sets it back to 0. Tailwind lets a theme add to its own utilities, and the variants follow.

Weight and width still come from `font-weight` and `font-stretch`. Bold italic was measured and keeps both. If Monaspace never loads, Menlo's own italic shows.

No app sets `font-variation-settings` or `font-feature-settings` today, so the theme can own both.

### Joined symbols

Monaspace 1.101 has nine sets of joined symbols for code. They are off today and stay off unless a class asks.

| Class | The font's name for it | Joins |
|---|---|---|
| `font-ss01` | Equal symbols | `!=` `===` `=~` |
| `font-ss02` | Comparisons | `>=` `<=` |
| `font-ss03` | Arrows | `->` `<-` `-->` |
| `font-ss04` | HTML tags | `</` `/>` |
| `font-ss05` | F# shapes | `\|>` `<\|` |
| `font-ss06` | Markdown strings | `###` `+++` |
| `font-ss07` | Centered colon | `::` `:=` |
| `font-ss08` | Centered period | `..=` `..<` |
| `font-ss09` | Double arrows | `=>` `<=>` |
| `font-ligatures` | All nine | |
| `font-ligatures-none` | None, inside something that turned them on | |

They combine. Each class sets a variable of its own and restates one `font-feature-settings` that reads all nine, so two classes on one element add up, and a class inside another keeps what its parent set.

Texture healing, which evens out narrow and wide letters, stays on as it is today.

### Long text

The site styles its guide text in `apps/design/src/styles/prose.css`. `apps/ai` styles each kind of block by hand with raw palette colors. Both become one class in the theme.

`prose` covers headings one to four, paragraphs, lists and lists inside lists, links, strong and emphasis, inline code, code blocks, quotes, rules, tables in a box that scrolls sideways, and pictures. Its first child has no space above and its last none below. Colors are roles, so it follows the appearance.

`prose-sm` is the same at 14px, for chat answers and dense panels.

The site drops its file. `apps/ai` wraps a message in `prose prose-sm` and keeps its own blocks only for what they do, such as the copy button on a code block.

## Icons

### One class

```html
<span class="icon-copy"></span>
<span class="icon-copy/20"></span>
<span class="icon-copy/24"></span>
<span class="icon-star-fill"></span>
```

| Class | Size | Cut |
|---|---|---|
| `icon-<name>` | 16px | Bold |
| `icon-<name>/20` | 20px | Regular |
| `icon-<name>/24` | 24px | Regular |
| `icon-<name>-fill`, with or without a size | 16, 20 or 24px | Fill, for a selected state |

The size picks the cut, as the programme decided. Nobody has to remember which goes with which.

A name is Phosphor's own name, so `icon-magnifying-glass`, and all 1,512 work. A size class such as `size-3.5` on the same element wins over the icon's own size.

An icon is a mask filled with `currentColor`. That is why it needs no script and no file, works in plain HTML, and can sit in a `::before`.

A sprite was the other way: one SVG file and a `<use>` for each icon. It needs a file served from the same origin, more markup, and cannot be used from CSS. Its one advantage is more than one color, which these icons don't have.

A mask has two weak points, and both were tested.

| Where | What happens without care | What the class does | Checked in |
|---|---|---|---|
| Forced colors | A background is repainted as the page, so the icon vanishes | `forced-color-adjust: preserve-parent-color`, which keeps the text color the system forced on the parent | Chrome and Firefox |
| Print | Backgrounds are not printed | `print-color-adjust: exact` | Chrome, to a PDF |

An icon is an empty element, so a screen reader passes over it. The control around it carries the name, as the guide already says.

### How it is made

The classes come from a small Tailwind plugin inside the theme, loaded by the theme's own CSS. An app that imports the theme has icons with no line added. The plugin writes a class only when an app uses it. A prototype compiled in about 100ms with the whole table loaded.

The compiled bundle, for apps without Tailwind, holds the core list in its three sizes and nothing else.

The table of drawings is one generated file in the package: each name, with its paths for the bold, regular and fill cuts. A script builds it from `@phosphor-icons/core`, pinned as a development dependency, and `check` fails if the file is stale. The package has no new dependency at run time. The table is about 1.8 MB, 470 KB compressed. Phosphor's MIT notice ships beside it.

The same table serves everything else.

- `@bruhs/theme/icons` exports `icon(name, { size, fill })`, which returns `{ box, paths }`, and the list of names. The disk map builds its `Path2D`s from it.
- The site's browser reads it.
- A Bruhs drawing is an entry in it, and wins over Phosphor's of the same name.

### The core list

The core list is every icon an app uses today: 47, not the 30 the programme guessed. It is in [core-icons.json](2026-11-25-fonts-and-icons/core-icons.json), each with its SF Symbol. Every name was checked against Phosphor 2.1.1 and every symbol against macOS.

The core list is what the bundle carries, what the Mac table covers, what the site's search lists, and what Bruhs would draw.

`bruhs-theme-swift` emits the Mac table: each core icon and its symbol name.

### Moving the apps

| App | Today | After |
|---|---|---|
| Site | 22 Phosphor paths pasted into `src/site/icons.ts`, drawn by `Icon.astro` | Classes. Both files go. |
| `apps/ai` | 11 Lucide icons through Iconify | Classes. `@iconify-json/lucide` goes. Iconify stays for the file type logos. |
| `apps/domains` | One icon from `lucide-react` | A class. The dependency goes. |
| `apps/storage`, web | Nine icons from `lucide-react` | Classes. The dependency goes. |
| Disk map | Eight Heroicons paths and a padlock, copied into `kind-glyphs.ts` and `map-marks.ts` | The fill cut from the package. |
| Pith | Notices name Heroicons 2.2.0 | Notices name Phosphor 2.1.1. Heroicons leaves them. |

The disk map's glyphs change shape, which is a change to a shipped app. It goes out in Pith's next release, and Pith's own gates run before this project is called done.

## Bruhs' own icons

### The trial

Twelve icons the apps use most were drawn and set against Phosphor: check, x, caret-down, arrow-right, magnifying-glass, copy, link, file, trash, gear, warning and lock. The sheet shows them at true size on dark and on light, with their pixels enlarged, and at work in buttons, a field, a menu and a warning.

What the captures show: on a standard screen the Bruhs drawings have cleaner upright and level strokes, since their edges sit on the pixel grid and Phosphor's are scaled from a 256 grid. On a Retina screen both are sharp, and the difference is the ends. Bruhs cuts them flat, as Monaspace cuts its strokes. Phosphor rounds them.

Whether that is better is Bryant's call, by eye.

### The drawing rules

| Rule | What it asks |
|---|---|
| Grid | 16px, with 1px left clear all round. Every straight edge sits on a whole or a half pixel. Outer edges take whole pixels where the picture allows. |
| Stroke | One weight, 1.5px, at 16, 20 and 24. The picture grows and the stroke does not. |
| Ends | Flat. A level or upright stroke ends square. A slanted one ends in a corner on the grid. Nothing is rounded off. |
| Corners | Joins are sharp. A box takes a 2px corner outside. Circles stay circles. |
| Overlap | A part behind another stops 1px short of it. Lines never cross. |
| Axis | A picture with a stroke down its middle is centred on 8.25, so that stroke's edges land on the grid. |
| Slant | 45 degrees where the picture allows. |

### How a drawing is kept

A drawing is a short function of a pen: lines, boxes, rings and arcs on the 16 grid. Run at 16, 20 and 24 it gives a filled outline at each size, with the stroke held at 1.5px. So one source gives all three sizes, a mask, and a path for a canvas, with no stroke to expand and no outside tool.

The grid rule holds at all three sizes. Scaling the 16 grid by 1.25 or 1.5 moves most edges off the half pixel, so the pen snaps each coordinate to the nearest half pixel at the size it is drawing. Where snapping bends a picture, the drawing sets that size by hand. If a drawing can't be made to hold at 20 or 24, Phosphor keeps that size for that icon, since the table holds each size on its own.

The pen and the twelve trial drawings are in [draw.mjs](2026-11-25-fonts-and-icons/draw.mjs) and [trial-icons.mjs](2026-11-25-fonts-and-icons/trial-icons.mjs). They are the starting point for the build, not throwaway. The trial was drawn and judged at 16. Its pen does not snap yet, and three of the twelve miss the grid at 16 in small ways: the arrow's head, and edges in the gear and the warning that sit under another part.

### If the answer is yes

The build draws the rest of the core list by these rules. A drawing replaces Phosphor's of the same name by joining the table. No app changes.

A drawing goes in when it holds up on four counts: it reads as the same thing as Phosphor's, it is as clear on a standard screen as on a Retina one, it sits right beside a Monaspace label, and it works on dark and on light. That is judged at 16, 20 and 24. Claude judges each against the sheet. Bryant sees the whole set at all three sizes on one sheet before the project is called done, and any icon he turns down goes back to Phosphor by deleting its entry.

A fill cut is drawn only for an icon an app shows selected.

### If the answer is no

The twelve trial drawings are dropped. The own set is the faces and the fruits.

### The icons no library has

These are drawn either way. The sheet shows first sketches of all of them, for direction.

| Set | Icons | How they are drawn |
|---|---|---|
| The Bruh's faces | `bruh`, `bruh-happy`, `bruh-sad`, `bruh-surprised`, `bruh-wink`, `bruh-asleep`, `bruh-dead` | A solid disc with the face cut out of it, as the logo is a solid. The face sits a little right of centre, as the logo's does. It holds at any size, so one works in an empty state at 40px. |
| The nine fruits | `lychee`, `persimmon`, `durian`, `pandan`, `blueberry`, `mangosteen`, `dragonfruit`, `rambutan`, `longan` | In the set's outline, by the rules above. On the site each sits beside its color, in that color. |

The sketches are in [fruit-and-face-sketches.mjs](2026-11-25-fonts-and-icons/fruit-and-face-sketches.mjs). None of the sixteen names is taken by Phosphor.

## The site

**Typography** gains what this project adds: which characters are covered and when the extended file loads, italics, the nine sets with a switch for each in the tester, long text in both sizes, and the stand-in font.

**Icons** becomes the browser.

- How to write one: the class, the sizes, fill, color, and the name a control needs.
- The core list, each with its class and its SF Symbol. A Bruhs drawing is marked as one.
- All of Phosphor, behind the page's own filter. The table is fetched when the filter is first used, not with the page.
- The fruits and the faces.
- A click copies in the site's format control, which here offers the class, the HTML, the SVG, the path data and the SF Symbol.

**Search** lists every core icon, every face and every fruit, and opens the icon on its page. The rest of Phosphor is found with the page's filter.

Both pages follow the shell's rules from project 2: keys, copying, touch sizes, dark and light, forced colors.

## The package

- Version 0.7.0, with a changelog entry.
- `AGENTS.md` section 5 gains italics, the sets, `prose` and the stand-in. Section 11 is rewritten for Phosphor and the classes. Section 18 gains the symbol table.
- `bruhs-theme-fonts` copies the `extended` folder too.
- The linter gains two rules. `icon-unknown`: a class `icon-<name>` whose name is not in the table, which would otherwise draw nothing and say nothing. `icon-set`: an import of `lucide-react` or `@heroicons`, or an Iconify class for Lucide or Heroicons.
- Tests hold: the font files to their checksums, each range to what its two files hold, the table to its source, the plugin's output for each size and cut, the core list to the table and the bundle, and the guide to what the classes are called. For a Bruhs drawing, every straight edge that shows sits on the grid at 16, 20 and 24.
- The site's browser tests gain: the lean of an `em` is 11 degrees, the fitted stand-in is as wide as Monaspace, an icon paints in forced colors, a page of Latin text and a key sign fetches no extended file, and an emoji keeps its color.

## Approaches

### Fonts

| Way | What it costs | Why not |
|---|---|---|
| Stay on 1.101 | Nothing | Other scripts, arrows and box lines stay in the system's font. The programme asked for more. |
| Swap 1.400 in whole | 385 KB becomes 1,496 KB for a page with three families. Every label moves 1px. Pith's name lookups and layout need redoing. | It pays on every page for characters most pages never show. Safari cannot be corrected. |
| **Both, split by character** | Five more files in the package, 2.9 MB, and as much again in the tarball, which carries the fonts twice: beside the theme and beside the bundle. About 500 KB for one family, once, on a page that shows a new character. | The pick. Nothing moves, and the new characters arrive. It gives up 1.400's new options for Latin letters, such as other zeros. |
| Cut our own files from 1.400 | A build step with font tooling, files under a name of our own as the license requires, and upkeep at every release | Smaller downloads for the extended characters, at the price of maintaining a font. Worth a look only if those downloads prove heavy. |

### Icons

| Way | Why not |
|---|---|
| A sprite | Needs a served file and more markup, and can't be used from CSS. |
| Inline SVG components | One per framework, and nothing for plain HTML. |
| An icon font | Poor for screen readers, and blurs at small sizes. |
| Iconify's plugin for everything | No room for a Bruhs drawing to replace an icon without the apps changing, and nothing for the compiled bundle. |
| **Mask classes from the theme's own table** | The pick. |

## Done when

- Every app renders the same as before for text 1.101 covers. A capture of each app before and after shows no changed pixel outside italics and newly covered characters.
- Greek, Cyrillic, Vietnamese, arrows and box lines render in Monaspace in each app that shows them.
- An `em` leans 11 degrees with the font's own shapes in Chrome, Firefox and Safari.
- A paragraph keeps its line breaks when Monaspace arrives, in the three engines on a Mac.
- No app imports Lucide or Heroicons. The linter says so.
- The site has its Typography additions and its icon browser, and search finds icons.
- `apps/ai` and the site use `prose` and have dropped their own.
- Pith's gates pass, its notices are right, and its fonts are found by name as before.
- The guide, the changelog and the version are updated, and all nine checks pass.
- Bryant has seen the final icon sheet.

## Left to the builder

- Which system fonts get a fitted face besides Menlo, and their numbers. Each is worked out from the font's own file or its maker's published metrics. A font whose numbers can't be confirmed gets no face. Candidates: Consolas, Cascadia Mono, DejaVu Sans Mono, Liberation Mono, Droid Sans Mono, Courier New.
- Whether the stand-in gets bold and italic faces of its own, or only regular.
- The shape of the generated table, and where the pen and the drawings live in the package.
- How the browser keeps 1,512 icons quick to scroll.
- Whether Safari and Firefox checks run as a pass by hand or as tests. [webkit-snapshot.swift](2026-11-25-fonts-and-icons/webkit-snapshot.swift) renders a page in the system's WebKit off screen. Playwright's WebKit would not start on this macOS.
- Exactly which elements inside `apps/ai`'s blocks keep classes of their own.

## Calls made

Claude made these. Each is open to a no.

- **Italics are set on the element, not declared on the font.** The programme's way was measured and fails in Safari and Chrome.
- **The stand-in is fitted with CSS, not a second font file.**
- **Set classes carry the font's own numbers,** `font-ss01` to `font-ss09`. Invented words would need a table to decode either way.
- **Long text is `prose` and `prose-sm`.**
- **Icons are named as Phosphor names them.** No second vocabulary to keep in step.
- **The size is written `/20` and `/24`** and picks the cut.
- **The classes come from a plugin, and Phosphor's drawings are copied into the package** by a script rather than read from a dependency at build time.
- **The core list is 47,** everything in use, rather than a chosen 30.
- **A drawing is code,** a function of a pen, rather than an SVG file.
- **One stroke, 1.5px, at all three sizes.** Phosphor's regular cut is 1.25px at 20.
- **The grid holds at 20 and 24 too,** by a pen that snaps, with Phosphor as the way back for a size that won't hold.
- **The extended range is exact and leaves default emoji to the system.**
- **The faces are solids and there are seven.** The fruits are outlines.
- **Claude judges each new drawing, and Bryant sees the set once at the end.**
- **Pith gets no extended font files** in this project.
- **File type logos in `apps/ai` stay on Iconify.**
- **The earlier mockups' fonts were replaced.** Four cut-down copies of Monaspace sat in `2026-11-24-bruhs-complete-system/fonts/` under the font's own name, which its license does not allow. They are removed, and those pages now load the package's files.

## Changed in the build

The type half is built. A review of the build found these, and each is fixed. Each is open to a no.

- **80 characters are left to the system, not 44.** A sign written with its selector fetched an extended file and showed the system's emoji. See Which Monaspace.
- **A character Monaspace lacks is drawn 3% larger.** The key sign in a key hint comes from the fitted stand-in, at Monaspace's width. That goes against "no changed pixel outside italics and newly covered characters" inside the boxes of such signs, on purpose. Unfitted, the text beside it shifts when the font loads.
- **Family classes end in the stand-ins.** `font-neon` set the family alone, so text with a family class and no role had no stand-in, the site's wordmark among it.
- **Code takes the slant and the joined symbols of the text around it.** Tailwind's reset cuts `code`, `kbd`, `samp` and `pre` off from both. The design's line that no app sets either property missed that Tailwind does.
- **An inline style that asks for italics gets the slant.** A highlighter writes one. `font-style: italic` in a stylesheet of an app's own still stands upright, and the guide says what to add.
- **Consolas is fitted,** ahead of Courier New. Its files were on hand after all.
- **Long text leaves a link or a list with a class of its own alone,** and a `pre` inside a `code-block`. A block inside a list item or a quote keeps half the text's space. A long word breaks in a heading as in a paragraph.
- **The fonts' license ships beside them,** as `fonts/OFL.txt`.
- **Pith's web folder is filled by one function,** which a test runs. The build's own copy of the public folder had brought the extended fonts in and tripped the guard.

The icons half is built on Phosphor's drawings. These depart from the design, and each is open to a no.

- **`icon()` takes the icon, not its name.** An app writes `import { icon, lock } from "@bruhs/theme/icons"` and `icon(lock, { fill: true })`. A lookup by name would carry every core drawing into an app that draws one. `CORE_ICONS` lists the names.
- **An icon gives way to any utility.** Its size, display and alignment sit in a layer under the utilities, so `size-3.5`, `hidden` and `block` on the same element win, and an icon in a `::before` has its box too. It is `vertical-align: middle`, so it sits right beside text outside a flex row.
- **In forced colors an icon gives up a color class of its own** for the color the system gives the text around it. `preserve-parent-color` alone hands that color down only to an icon with no color of its own.
- **Four names on the core list changed,** and it is still 47. The list was made by meaning, and four names drew something other than what the apps show: the site's link, filter and page marks and its outward arrow are Phosphor's `link-simple`, `funnel-simple`, `file-text` and `arrow-up-right`, and the disk map's document glyph is a page with lines too. Those four replace `link`, `funnel`, `file` and `arrow-square-out`, so the site looks as it did.
- **The Icons page shows the core list as tiles,** each with its name and its SF Symbol. The 1,465 other Phosphor icons load when someone filters or asks for them. The page draws its tiles from the table, not with classes, which would have put 141 icon rules in the stylesheet every page loads. Search shows a core icon beside its name.
- **The guide's examples and the site's demos name core icons only.** The compiled stylesheet is built from the guide and holds no others. So the button that read "New item" with a plus reads "Search" with a magnifying glass, since plus is not one of the 47.
- **The dot in the chat's stop button is a shape,** a round 2px mark, and no icon. No core icon is a dot.
- **The disk map's padlock sits in a 12px square,** and a header keeps 14px for it where it kept 12. The lock itself is the size it was.
- **The disk map draws the bold cut for its kinds, not the fill cut.** In the fill cut, code, binary, image and film strip are four filled rectangles with small cut-outs, and read as one at 14px. In the bold cut all eight differ. The padlock keeps the fill cut. Bruhs' own drawings must each keep an outline of their own at that size.
- **The list of kinds and the hover card build their pictures from the drawings the map fills,** so a kind can't show one glyph on the map and another beside its name.
- **Pith's stylesheet no longer reads the web app's two controls.** It would have shipped four icons its page never shows. Pith's smoke test looks for Phosphor's copyright line where it looked for Heroicons'.
- **The domains app has a test,** its first, which its check runs.
- **The linter judges an unknown `icon-` name only where classes are written.** A word in a comment, an id or a class a stylesheet of the app defines passes. A slip in a real icon's name is reported anywhere.
- **The site credits Phosphor and serves its license** beside the table of drawings.

Bruhs' own drawings came last: the 47 core icons, the faces and the fruits. These depart from the design, and each is open to a no.

- **All 47 hold at 16, 20 and 24.** None is left to Phosphor at any size. The pen gained what that took: a middle for a stroke down the picture's middle, a distance from it that lands an edge on the grid, a length left unsnapped, and a value picked by size.
- **Where a rule and a picture pulled apart, the picture's meaning won.** The hash's lines cross, since a crossing is what the sign is. The notes have solid heads on a level beam, and the film strip is two solid bands with holes cut in them, because a 1.5px ring that small has no hollow to show. `link-simple` is drawn level, as the trial drew `link`.
- **A size is set by hand where snapping left a smear.** The pause bars, the three dots, the keyboard's keys and the page's lines sit on whole pixels at each size. So do a face's eyes: a shut eye is a chevron at 16 and half a ring above, and a crossed eye is one outline 3, 4 and 5px square.
- **A gap between two parts holds a whole pixel.** A 1px gap between two half pixels is two grey rows on a standard screen, and the parts read as one. So a mark's dot sits a clear row from its stem, the bin's ribs a clear column apart, and the monitor's foot a clear row under its screen. A test scans every drawing for such a gap, and another counts each drawing's pieces and hollows at every size. The review of the build found twenty-four of these gaps, and the warning's stem closing its triangle at 16.
- **The clock that runs back was redrawn after the review.** Its ring opens on the left, with the arrow's head at the top of the opening, as Phosphor's has it. It had read as a clock with a bar across it.
- **The wink smirks.** Its mouth turns up on the winking side, where the sketch had it flat. One changed eye is 2 pixels of difference from the plain face at 16.
- **Three fruits left their sketches.** The durian lost the thorns on its face, which read as a face in a cog. The mangosteen's row of sepals read as a lid, and is a thick stalk with a round sepal either side. The rambutan has twelve fine hairs where it had ten.
- **A face or a fruit has no fill cut,** and `icon-bruh-fill` is no class. The linter says so, where it would have passed a class that drew nothing. `@bruhs/theme/icons` carries the core icons and not these sixteen.
- **The Icons page says once that all 47 are Bruhs' own,** in the Core section's words. A tile says "Phosphor's drawing" only if it is the exception, and none is. A mark on every tile would tell nothing apart.
- **The fruits are in their own color on the Colors page only,** each before its scale's name, in the scale's 700 shade. On the Icons page they are in the text's color like every tile, since the theme has no class that gives a hue an ink for both dark and light.
- **Search leads with a color before the fruit of the same name.** An icon that shares its name with a section follows it, and no other order changed.
- **The compiled stylesheet holds the sixteen too,** at the three sizes: 189 icon classes, and 76 KB more.
- **On a standard screen,** 37% of the pixels a Bruhs drawing inks at 16 are inked fully, where Phosphor's of the same name inks 21% fully. At 20 it is 36% against 17%, and at 24 it is 37% against 25%. It is higher for 41, 44 and 40 of the 47. The rest are ties, the magnifying glass at every size, the copy and the two locks at 24 by a few points, and four with almost no fully inked pixel: `code` at 16 (6% against 17%), `check` at 20 (2% against 30%) and `caret-up-down` at 20 and 24 (none, against none and 31%). In those four a 45 degree stroke falls across two pixels at 90% each, where it otherwise has one at 100% between two at 56%: a line a little heavier, which this count scores as nothing. An arrow's head has one arm of each kind, since its tip sits on a quarter pixel.
