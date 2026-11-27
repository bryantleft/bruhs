# Changelog

## 0.10.0 (2026-11-27)

Mac and mobile. Nothing in the stylesheet changes.

### Added

- **`BruhsTheme`, a Swift package.** `packages/swift` in this repository holds the theme's native half for Mac apps: the generated tokens, `BruhsFonts`, `BruhsType`, `BruhsBadge`, the button tones, `bruhsWell()`, `BruhsSidePanel`, `BruhsScroller` and `bruhsScrollers()`, and `BruhsSkeleton`, all of them Pith's until now. An app registers Monaspace from the folder it ships the files in, with `BruhsFonts.register(folder:)`, and can set `BruhsType.scale` to its own text size, which every type role follows. It is a path dependency: SwiftPM reads a package from a repository's root.
- **`bruhs-theme-lint-native`.** The native rules that were Pith's: no system accent or system colors, no large titles in content, type from `BruhsType`, a skeleton for a wait of unknown length, and no bullets, middle dots or dashes in interface text. `@bruhs/theme/lint-native` exports them, for an app that adds rules of its own.
- **`bruhs-theme-tokens react-native`.** One module for a React Native app, which imports nothing: the palette, the public roles in dark, light and both increased-contrast appearances, the radii in points, the motion in milliseconds and Bézier numbers, and the Monaspace names. A role drawn at an alpha is `rgba()`.
- **Section 18 is Native apps.** It covers the Swift package, the native lint and React Native.

### Changed

- **`bruhs-theme-swift` writes `public` declarations,** so the file works inside a Swift package as well as an app. An app that kept its own copy finds it changed by its `--check`, and is right after it regenerates.
- **A brand file's stamp covers the size it is drawn at,** so a favicon drawn at the wrong size no longer passes. Every PNG and ICO that 0.9.0 wrote fails `bruhs-theme-brand --check` until the app writes its brand files once more, with its own `brand` script. The pictures don't change.

### Fixed

- **`bruhs-theme-brand` names an empty or cut-short PNG or ICO** as out of date, where it stopped with an error.
- **`bruhs-theme-brand` takes no flag as another flag's value.** `--name --check` printed nothing wrong and named the app "--check". It now prints the usage, as a flag with no value at all does.

## 0.9.0 (2026-11-27)

Brand assets. Nothing in the stylesheet changes.

### Added

- **`@bruhs/theme/brand`.** The Bruh as files, drawn from `bruhGeometry` and the token file's colors, with no dependencies. `bruhSvg()` draws it in any expression, cut and palette. `bruhFeatures()` draws its eyes and mouth at any centre and size, for art with a body of its own. `appIconSvg()` sets it on the darkest longan at 62.5% of the side, inside the circle a maskable icon may be cut to. `webManifest()` and `icoOf()` write a manifest and an ICO.
- **Two cuts.** The large cut is the logo as drawn. The small cut, for 64px and under, draws the eyes and mouth twice as tall and the eyes a little wider, so a face shows at 16px where the large cut's features are a quarter of a pixel.
- **`@bruhs/theme/brand/card`.** The design site's card for a shared link, as `cardSvg()` and `renderCard()`. It needs `satori` and `@resvg/resvg-js`, which the package names as optional peers.
- **`bruhs-theme-brand`.** Writes an app's favicons, app icons and manifest into its public folder, and with flags each expression as a logo file and a card. `--check` writes nothing and fails, naming each file, when the files are not what the tokens draw. A PNG carries a stamp of the drawing it was rendered from, so the check compares drawings and needs no renderer. Writing needs `@resvg/resvg-js`.
- **Brand assets in the guide.** Section 20: the pieces, the files an app needs and the four lines that link them, and the logo's rules. The script and When in doubt are now sections 21 and 22.

## 0.8.0 (2026-11-26)

Motion and components. An app that imports `index.css` renders as it did on 0.7.0, apart from what is listed under Changed. Its stylesheet is about 35 KB larger, under 5 KB compressed, since it carries every component class whether or not the app draws it. A site that wants none of them imports `styles/base.css`.

### Added

- **`styles/base.css`.** The theme without its component classes: the tokens, the roles, the fonts, the utilities and the icons. A site that shares only the tokens imports it in place of `index.css`, and its stylesheet carries no class it didn't ask for. `index.css` is that file and then `components.css`, so an app that imports `index.css` gets what it always got.
- **Four named ways to enter and leave.** `animate-fade-in`, `animate-rise-in`, `animate-drop-in` and `animate-pop-in`, each with an `-out` that is the same motion in reverse. Entering takes `duration-standard` on `ease-entrance` and leaving `duration-fast` on `ease-exit`. A `duration-*` or an `ease-*` beside one is taken, as a transition takes it: `animate-fade-in duration-bloom`. With reduced motion none of them runs. An entrance leaves nothing behind once it has ended, and a fade moves nothing, so what is fixed inside a page that fades stays where it is. `--motion-distance` and `--motion-pop` hold how far a rise travels and the size a pop starts from, and the dialog reads the second.
- **Tones.** A fruit as four colors that follow the appearance: `--tone-soft`, `--tone-soft-text`, `--tone-ink` and `--tone-ring`. A class sets them: `tone-lychee`, `tone-persimmon`, `tone-durian`, `tone-pandan`, `tone-blueberry`, `tone-mangosteen` and `tone-dragonfruit`, and `tone-accent`, `tone-normal`, `tone-warning` and `tone-critical` for what a color means. Everything inside a toned element takes its tone, in the appearance of the island it is drawn in, and `tone-none` takes it away again. Read the variables on a shape of your own, as in `bg-(--tone-soft) text-(--tone-soft-text)`. Each is held to 4.5:1 for its text and its ink on every surface, in dark, light and both increased-contrast appearances. A stylesheet carries only the tones its source names. `@bruhs/theme/tokens.json` lists them under `tones` and `toneMeanings`.
- **`badge` and `badge-outline`.** A status or a kind as one class, where the guide had three recipes of utilities that only worked in dark. Neutral by itself, and any tone beside it: `badge tone-pandan`. An icon goes inside it at `size-3.5`, with `pl-1` or `pr-1` on the badge beside it. Inside a `menu-item` a badge takes the stronger of its colors, which reads on a highlighted or a chosen row.
- **`link` and `link-quiet`.** A text link outside long text, drawn as `prose` draws one: the accent, with a line at 40% that is whole under the pointer. `link-quiet` takes the color of the words around it. A tone gives a link a fruit. An icon inside one takes `ml-1` or `mr-1`.
- **`field`, `field-help` and `field-error`.** A control under its label, with a hint or an error below it, 8px apart. A plain `label` or a `legend` inside a `field` takes the label type, and a `fieldset` can be one.
- **`select` and `select-sm`.** A class on an element around a native `<select>`. The wrapper draws the field and the theme's caret, and shows focus, an error and a disabled control by looking at the select inside it. The control keeps its own menu, its keyboard and its place in a form.
- **`checkbox`, `radio` and `toggle`.** One class on the native input, where the guide had recipes of ten to thirty utilities and an SVG that only worked in dark. A checkbox's mark is the theme's `check` icon in the color of a primary button's label, and it follows the box when a utility sizes it. A partly chosen one shows a bar. `aria-invalid="true"` gives a checkbox a critical edge, and a radio group its radios, set on the radio or on a `role="radiogroup"` around them. A toggle is a checkbox with `role="switch"`: its knob is a quiet gray when it is off, and the color of a primary button's label when it is on. All three keep their fill and their mark in print, and are the system's own controls in forced colors. With reduced motion the mark and the knob fade and do not move.
- **`choice`.** A control beside its words, in a label that a press anywhere on reaches. The control sits on the middle of the first line, and a second line goes in `field-help`.
- **`input-sm`.** The small field. It and `select-sm` are as tall as `btn-sm`.
- **`tabs` and `tab`.** A list of tabs on a hairline, with a line in the accent under the chosen one. A tab that swaps a panel is a button with `role="tab"`, chosen by `aria-selected="true"`. A tab that is a page is a link, marked with `aria-current="page"`. A list that does not fit scrolls sideways.
- **`breadcrumb`.** One class on the list. It draws the carets between the items, so none is written and none is read out, and cuts a long name at 15rem. The current place carries `aria-current="page"`.
- **`disclosure` and `disclosure-group`.** A class on a native `details`: the theme's caret before the summary's words, which turns as it opens. Several in a `disclosure-group` sit on hairlines, and one `name` on them keeps one open at a time where the browser knows the attribute.
- **`table`, `table-hover` and `table-compact`.** A class on a native table: rows on hairlines with no stripes, and headings in the small label type. `table-hover` lights the row under the pointer and `table-compact` is the dense one. A heading with a button and `aria-sort` draws its own arrow, and sorting the rows stays the app's. A row with `aria-selected="true"` takes the selection tint. A table in long text keeps the look `prose` gives it unless it carries the class.
- **`alert` and `alert-title`.** A message that stays on the page. Neutral by itself, and any tone beside it: `alert tone-critical`. With an icon first, everything after it lines up with the words, so an action sits under them. The icon takes the tone's ink and the words its soft text, and a `link` inside takes the alert's color.
- **`progress` and `meter`.** One look for the two native elements: a 6px track, filled in the accent or in a tone's ink. A `progress` with no value has a part that crosses the track. A `meter` given `low`, `high` or `optimum` takes the status colors as the browser judges its value.
- **`skeleton`.** A block that holds a place while something loads, sized with utilities. It breathes, and holds still for reduced motion, as the crossing part of a `progress` does.
- **`sheet`.** A class for a native `dialog` in place of `dialog`: it sits at the foot of the window, as wide as it, and rises into place. It is never taller than the window, and keeps clear of the home indicator. A utility gives it a width on a wide window, as in `sheet sm:mx-auto sm:max-w-md`.
- **Marks that slide.** Where a browser has CSS anchor positioning, the line under the chosen `tab` and the raised part of a `segmented` control slide to the next choice, with no script. A `[popover]` that carries `popover` opens under the button that opened it and flips near an edge. Where a browser can ease to a size of `auto`, a `disclosure` eases open. A browser without these draws what it drew before, and nothing slides or eases for reduced motion.
- **`toast` and `toaster`.** A message that leaves by itself, and the corner toasts stack in: the bottom right of the window, and the foot of a phone. A toast is a floating surface and stays whole, and only its icon takes a tone. It rises in, and sinks out once it carries `data-leaving`. The corner can be a popover, which sits above an open dialog.
- **`palette`, with `palette-field`, `palette-list`, `palette-heading`, `palette-status` and `palette-keys`.** A command palette beside `dialog`: a field, a list of `menu-item` rows under headings, a line for when nothing matches, and the keys that work in it. It opens near the top of the window, its list scrolls, and its rows are 44px under a finger.
- **`@bruhs/theme/script`.** One optional file with no dependencies, for what markup alone can't do. It chooses a tab on a press or an arrow key, moves through a menu and a command palette with the keys, filters a palette that carries `data-filter` and opens one on its `data-hotkey`. Where the browser can't, it places a popover menu under its button and closes a `closedby="any"` dialog on a press outside. It shows a checkbox marked `data-indeterminate` as partly chosen. Two functions are an app's to call: `toast()` makes a toast and queues it, three at a time, and `leave()` waits for something to leave. After it changes a choice it fires `bruhs:select`. It keeps its state in the page's own attributes, so it works beside a framework, and importing it on a server does nothing. It acts on any tab list, menu or list by its role: what sits inside an element marked `data-bruhs="off"` is left to whoever runs it. A page on the compiled stylesheet loads it as `dist/bruhs.js`, which is held to 6 KB compressed. Nothing in the stylesheet needs it.
- **`recipe` in `bruhs-theme-lint`.** It reports an old recipe where its utilities appear together, and names the class to write: the soft badge and the outline badge, a checkbox or a radio drawn by hand, the old toggle's track, and a select stripped of its look. A soft fill with its ring is a tinted panel unless it is set in the small label type, and is not reported. Neither is a chip that fills when it is checked, `appearance-none` on a control of your own, or a comment that names any of these.
- **`animation` in `bruhs-theme-lint`.** It reports `animate-spin`, `animate-ping`, `animate-pulse`, `animate-bounce` and a bracketed `animate-[…]`, and names what to write. None of those stands still for reduced motion. A stylesheet's own `@keyframes` are not read.

### Changed

- **The tokens are in `styles/base.css`.** The `@theme` block moved there from `index.css`. Nothing changes for a stylesheet that imports `index.css`. A script that read the palette out of `index.css` as text finds none there now: read `@bruhs/theme/tokens.json`, or `base.css`.
- **The chosen row of a menu takes the selection tint.** A `menu-item` marked `aria-selected="true"`, `aria-pressed="true"`, `aria-checked="true"`, `aria-current` or `data-selected` is the choice made, and keeps the tint under the pointer. The row the pointer is on, and one marked `data-highlighted`, keep the plain fill. Until now all of them took the plain fill and looked the same. `aria-checked` and `data-selected` are new to the class. An attribute that says `"false"` marks nothing. A destructive row keeps its soft danger fill in every one of these states. In forced colors both kinds of row take the same frame, so say the choice with a mark or a word too.
- **A `menu-item` that is a disabled button looks disabled.** The class read `aria-disabled` alone. It reads `disabled` as well, and such a row takes no fill under the pointer.
- **A `[popover]` that carries `popover` opens under the button that opened it,** where a browser can place one thing by another: 4px away, from the button's edge, on the side with room. On 0.7.0 it opened in the middle of the window. One shown by a script alone has no button to open under, and opens at the top left corner of the window. For that one, and for a popover your own script places, write `position-area: none` on it and place it yourself.
- **The raised part of a `segmented` control slides** to the item that is pressed, where a browser can tie one thing to another, as the line under a chosen `tab` does. Nothing moves for reduced motion, and at rest a control looks as it did.
- **Under a finger the theme sizes its own controls.** With a coarse pointer a `btn` keeps its look and takes room 44px tall around it that draws nothing, as `btn-icon` already took 48px. `menu-item` and `segmented-item` grow to 44px, and so does a `choice`. `input` and `select` are 44px tall, and `input-sm` and `select-sm` are set in 16px type, which a phone does not zoom the page for. A checkbox and a radio are 20px and a toggle 44 by 24. Set one in a `choice`, whose row is the room and is as wide as its column there. Take `pointer-coarse:min-h-11` off an element that carries one of these classes: a button with it would grow where it is meant to keep its look. The guide's rule to size a choice control by the window's width is gone.
- **The guide's recipes for badges and form controls are gone.** Sections 10.11 to 10.17 are Badge, Link, Field, Select, Checkbox, Radio and Toggle, each on a class. Markup written from an old recipe still draws as it did, in dark alone, and `bruhs-theme-lint` reports it under `recipe`.
- **Thirty-six more names are the theme's.** `badge`, `badge-outline`, `link`, `link-quiet`, `field`, `field-help`, `field-error`, `input-sm`, `select`, `select-sm`, `checkbox`, `radio`, `toggle`, `choice`, `tabs`, `tab`, `breadcrumb`, `disclosure`, `disclosure-group`, `table`, `table-hover`, `table-compact`, `alert`, `alert-title`, `progress`, `meter`, `skeleton`, `sheet`, `toast`, `toaster`, `palette`, `palette-field`, `palette-list`, `palette-heading`, `palette-status` and `palette-keys`. `table` is also a utility of Tailwind's: the theme's rules are written for a `table` element alone, so `display: table` on anything else is as it was. A class of your own by one of them now takes the theme's rule as well. Rename it, or import `styles/base.css` if you want none of the theme's classes.
- **`animate-fade-in` and the other seven are the theme's names, and so are the eleven `tone-` classes.** A class of your own by one of them now takes the theme's animation or the theme's tone as well: rename it, or delete it and use the theme's.

## 0.7.0 (2026-11-25)

Type and icons. Text that Monaspace already drew renders exactly as it did on 0.6.0. An app that runs `bruhs-theme-fonts` has nothing to do. An app that hosts the fonts itself adds the `extended` folder beside them. Icons are new, and a page changes only when it writes one. An app that imports Heroicons or Lucide now fails `bruhs-theme-lint` until its icons are classes.

### Added

- **More characters in Monaspace.** Greek, Cyrillic, the rest of Vietnamese, arrows, math signs, box lines and blocks. They come from Monaspace 1.400, in `fonts/extended/`. A page fetches one of those files only when it shows such a character, so a page that doesn't is no heavier. A file weighs 445 to 796 KB. Emoji stay with the system, and so does a sign that can be written as one, such as the warning sign. The 1.101 files are unchanged and still draw everything they have.
- **A fitted stand-in.** Until Monaspace loads, text shows in a system font resized to Monaspace's width and line height, so a paragraph keeps its line breaks when the font arrives. `--font-fallback` holds the list, and every stack in the theme ends in it. Menlo, Cascadia Mono, Consolas, DejaVu Sans Mono, Liberation Mono, Droid Sans Mono and Courier New are fitted. Safari fits the width and not the height, so text there shifts by a pixel.
- **Italics of the font's own.** `<em>`, `<i>`, `<cite>`, `<dfn>`, `<var>`, `<address>` and `italic` take Monaspace's 11 degree slant, with the letter shapes drawn for it. `not-italic` stands text upright again. Text a highlighter sets italic with an inline style slants too.
- **`font-ss01` to `font-ss09`, `font-ligatures` and `font-ligatures-none`.** A class for each of the font's nine sets of joined symbols for code, one for all nine and one for none. All are off by default. They add up on an element and down the tree, into the code inside a block.
- **`prose` and `prose-sm`.** One style for long text written as plain HTML: headings, paragraphs, lists, links, emphasis, code, quotes, rules, tables and pictures. `prose-sm` is the same in the small size, for chat and dense panels. A link or a list with a class of its own is left as it is, so a button inside long text stays a button.
- **`bruhs-theme-tokens fonts-css` and `fonts-bundle-css`.** They write every `@font-face` rule from the font files, each with `--check`.
- **`fonts/SOURCES.json`.** Which release each font file is from, with its checksum. Every file is the release's own, byte for byte.
- **`fonts/OFL.txt`.** The fonts' license, the SIL Open Font License, as Monaspace ships it. `bruhs-theme-fonts` copies it beside the fonts.
- **Icons as a class.** `icon-<name>` is 16px, `icon-<name>/20` and `icon-<name>/24` the two larger sizes, and `icon-<name>-fill` the solid cut. The names are Phosphor's, 2.1.1, and all 1,512 work. An icon is a mask in the text's color, needs no script and no file, and can sit in a `::before`. In forced colors it takes the color the system gives the text around it, and it prints. A Tailwind plugin the theme loads writes each class only when your source names it. `dist/bruhs.css` holds the 47 core icons, the faces and the fruits at the three sizes.
- **Bruhs' own drawings.** The 47 core icons, the ones the Bruhs apps use, are drawn by Bruhs under Phosphor's names. Each is drawn at 16, 20 and 24 in one 1.5px stroke, with its straight edges on the pixel grid and its ends cut flat, so it stays sharp on a standard screen. A gap between two parts holds a whole pixel there, so a mark's dot stays clear of its stem. The lock has a fill cut of its own. Phosphor draws every other icon: its bold cut at 16 and its regular cut at 20 and 24.
- **The Bruh's faces and the nine fruits.** Sixteen icons no other set has: `icon-bruh`, `icon-bruh-happy`, `icon-bruh-sad`, `icon-bruh-surprised`, `icon-bruh-wink`, `icon-bruh-asleep` and `icon-bruh-dead`, and `icon-lychee`, `icon-persimmon`, `icon-durian`, `icon-pandan`, `icon-blueberry`, `icon-mangosteen`, `icon-dragonfruit`, `icon-rambutan` and `icon-longan`. A face is a solid with the face cut out of it, so it holds at any size: `icon-bruh-asleep/24 size-10` is one at 40px for an empty state. They have no fill cut and no SF Symbol.
- **`@bruhs/theme/icons`.** The drawings of the core icons, for a canvas or an SVG you build yourself: `icon(lock, { fill: true })` gives the grid and the paths. Import an icon by name and a bundler carries only that one.
- **`BruhsSymbol`.** `bruhs-theme-swift` writes the SF Symbol for each core icon, so a Mac app shows the same icon the web does.
- **`icon-unknown` and `icon-set` in `bruhs-theme-lint`.** The first reports a name that is no icon wherever classes are written, a slip in a real icon's name anywhere, a size the set has no cut for, and a fill cut asked of a face or a fruit. It offers the nearest name when one is near. A class of your own that a stylesheet defines passes, and so does a word in a comment or an id. The second reports Lucide or Heroicons however they come in: a package for any framework, an Iconify name or an Iconify class.
- **`bruhs-theme-tokens icons` and `icons-module`.** They write the table of drawings from the pinned Phosphor package and the module from the table, each with `--check`.

### Changed

- **The guide names one icon set, the theme's.** It named Heroicons. Its component patterns write each icon as a class, where they showed an empty inline SVG to paste a drawing into. `bruhs-theme-lint` reports an import of Heroicons or Lucide through `icon-set`, so an app that took the old advice fails its check until each icon is a class. Section 11 of the guide has the names.
- **`icon-` is the theme's prefix.** A class named `icon-` and a Phosphor name now draws that icon, and so does one named for a face or a fruit. Rename a class of your own that starts with it: `icon-list` would draw the list, `icon-bruh` the Bruh's face and `icon-lychee` the fruit.
- **The browser no longer fakes a slant.** `font-synthesis-style` is `none` on `<html>`. In an app that sets a font of its own with no italic, text that was leaned over now stays upright. So does Monaspace under `font-style: italic` written in a stylesheet of your own: add `italic` to the element, or set `font-variation-settings: "slnt" -11` beside it.
- **A family class ends in the stand-ins.** `font-neon` and the other four set the family and then `var(--font-fallback)`, where they set the family alone.
- **Code takes the slant and the joined symbols of the text around it.** Tailwind's reset sets `font-feature-settings` and `font-variation-settings` to `normal` on `code`, `kbd`, `samp` and `pre`. The theme sets both to `inherit` there.
- **`bruhs-theme-fonts` copies folders.** It copies `fonts/extended/` along with the files it copied before.
- **A character Monaspace lacks is drawn at Monaspace's width.** A key sign such as ⌘ comes from the stand-in, 3% larger than the system font alone drew it.
- **`font-variation-settings` and `font-feature-settings` are the theme's.** It sets the slant and the joined symbols there. A value of your own on the same element replaces them.
- **The `@font-face` rules moved** from `index.css` to `fonts.css`, which it imports, and from `bundle.css` to `fonts-bundle.css`. An app that imports `index.css` or loads the bundle sees no difference.
- **`dist/bruhs.css` no longer loads fonts from `/fonts/`.** It carried the theme's rules for that path beside its own, which load from `./fonts/`. A page that showed a character Monaspace lacks then asked the site's root for two files that weren't there.

## 0.6.0 (2026-11-25)

Tools and the guide. Nothing in the stylesheet changed, so an app looks the same on 0.6.0 as on 0.5.0.

### Added

- **`bruhs-theme-lint --light`.** For an app that supports light. It adds the `neutral` rule, which flags raw `longan`, `rambutan` and `white` in a class, in `var(--color-…)` and in CSS, and names a role to use. A raw neutral is one tone in every appearance, so it is wrong in one of them. Pair it with `--ignore` to leave out files that are dark on purpose.
- **Type, fonts and layers in `@bruhs/theme/tokens.json`.** `type` holds the 21 text roles, each with its size, line height, weight, tracking and family. `font` holds the five families and `layer` the seven steps of the z-index scale. Each public role now says which property it is for: `bg`, `text` or `border`.
- **`@bruhs/theme/CHANGELOG.md`.** This file is an export, so a site or a tool can read it from the package.

### Changed

- **The guide's snippets use roles.** Eight lines that set a raw neutral now set its role, as in `text-fg-secondary` where they had `text-rambutan-400`. Seven recipes in section 10 are tuned for dark alone and say so, until each becomes a class.
- **One spelling.** The guide, the README and this file write "color" and "gray" throughout.
- **The guide has a site.** [design.bruhs.dev](https://design.bruhs.dev) shows every token, class and rule in dark, light and increased contrast. Each page is also plain text at its address plus `.md`, and the first page at `/index.md`, for an agent that needs one topic.

## 0.5.0 (2026-11-24)

Roles, light mode, increased contrast and forced colors. Dark apps keep their look apart from the changes listed under Changed, and they now follow the system's Increase Contrast setting.

### Added

- **Roles in CSS.** Every role in `src/lib/semantic.ts` is a `--role-*` variable. The 29 public ones have a utility, as in `bg-canvas`, `text-fg-secondary` and `border-hairline`; twelve more serve the component classes only. New roles cover raised surfaces, the scrim, neutral fills and the danger fill. They are declared on `:root` and on `:host`, so a shadow root that loads only the theme gets them.
- **Light and follow-the-system.** Set `data-theme="light"` or `data-theme="system"` on `<html>`, or on any element for an island. Dark stays the default. An island switches the roles and the text color inside it and paints no background. Islands nest, and the nearest one decides.
- **Increased contrast.** The theme's classes follow the system's setting. `data-contrast="more"` turns it on by hand and `data-contrast="standard"` turns it off, on `<html>` or beside `data-theme`. The nearer attribute wins. Neutral rings, soft buttons' rings, hover fills and the selection grow stronger with it, and soft text moves further from its fill.
- **Forced colors.** In a Windows contrast theme the component classes keep their edges, states and focus rings. An outline stands in for each ring, a highlighted row and the selected segment get a frame in the system's highlight color, and disabled controls are grayed.
- **Paper.** A page or an island that follows the system prints in light.
- **`bruhs-theme-tokens`.** One command writes the roles as CSS, the Swift tokens, a JSON token file and a hex palette for React Native, each with `--check`. It runs from a checkout and from an installed package, and so does `bruhs-theme-swift`, which used to stop when installed.
- **`@bruhs/theme/tokens.json`.** Every color, role and scale in one file. Its shape may change until 1.0.
- **Ring strengths.** `--ring-5`, `--ring-10`, `--ring-15` and `--ring-20`.
- **`menu-item-danger`.** A destructive menu row. It rests in the critical color and takes the soft danger fill when highlighted, where the critical color alone was 3.50:1 in dark.
- **A contrast check on every surface.** `verify-tokens` holds 96 pairs to their floor in each of four appearances. The critical status color is held to the text floor, 4.5:1, since errors and destructive rows use it as text.

### Changed

Every component class and the document defaults now use roles. In dark that changes twelve things.

Four fix a contrast failure:

- Menus, popovers and tooltips sit on a tone between `longan-800` and `longan-700`, not `longan-700`. Secondary text on them goes from 3.15:1 to 6.8:1.
- Scroll thumbs on cards, menus and dialogs are `longan-500`, not `longan-600`.
- A hovered `btn-danger` lightens less, so its label passes 4.5:1.
- A pressed `btn-primary` darkens less, so its label passes 4.5:1.

Eight merge near-identical values into one role:

- Text of ghost buttons, menu rows, keys and code is `rambutan-100`, not `rambutan-200`.
- Tooltip text, a highlighted menu row and the selected segment are `rambutan-100`, not `rambutan-50`.
- A segmented control's idle text is `rambutan-400`, not `rambutan-300`.
- Soft button fills are 16%, not 15%.
- An invalid field's tint is `lychee-400` at 5%, not `lychee-500`.
- Rings and neutral fills are `rambutan-100` at the same strengths, not white.
- Outline and ghost buttons hover with a 10% overlay, not solid `longan-800`, so the hover also shows on a card.
- The storage web app's selected rows and hover card text use the roles, not their own fallbacks.

Also:

- `--surface-ring` still takes a percentage. Prefer a strength variable, as in `var(--ring-10)`, so it follows increased contrast.
- The theme no longer sets `color-scheme: dark` on `<html>` itself. The roles set it.
- Component classes read roles, which resolve on the root. Overriding a palette color such as `--color-persimmon-500` on part of a page no longer re-skins the components inside it. Override the role there instead, as in `--role-accent-fill`. An override on `:root` works as before.
- `bruhs-theme-swift` and `bruhs-theme-tokens` stop at a flag they don't know, where they used to take it as the file to write.

### Removed

- `minContrast` on a role and `backgroundRoles`, from `@bruhs/theme/semantic`. `contrastChecks` replaces them.
