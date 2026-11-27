# Motion and components

**Status:** Approved by Bryant on 2026-11-26, with the pick on all three choices below · **Updated:** 2026-11-26 · Project 4 of [Bruhs: a complete design system](2026-11-24-bruhs-complete-system-design.md)

Give the theme the pieces every app has been writing for itself. Seven long recipes become one class each. Nine components are new. Enter and leave get names. One small script does what HTML can't: a queue of toasts, arrow keys in tabs and menus, and a command palette's list.

Five pages show it, built with the real theme. Open them from a checkout, since they load the package's own fonts.

| Page | What it shows |
|---|---|
| [components.html](2026-11-26-motion-and-components/components.html) | Every class, on dark and on light |
| [choices.html](2026-11-26-motion-and-components/choices.html) | The three looks that are Bryant's to pick |
| [live.html](2026-11-26-motion-and-components/live.html) | The parts that move, to press. It carries its fonts, so it opens anywhere |
| [touch.html](2026-11-26-motion-and-components/touch.html) | The same controls under a finger |
| [playground.html](2026-11-26-motion-and-components/playground.html) | A demo on the site, with its controls |

[proto.css](2026-11-26-motion-and-components/proto.css) is the look of every new class, written out, apart from the sheet, which is the site's own rule and moves as it is. This document names the classes and their markup, and that file is how each is drawn. [build.mjs](2026-11-26-motion-and-components/build.mjs) builds the pages from it.

## The three looks that are Bryant's

Everything else follows from what the theme already draws. These three could go either way, and each is drawn both ways in choices.html.

| Choice | The pick | The other way |
|---|---|---|
| Tabs | A line under the chosen tab, in the accent | A folder tab that joins its panel: clearer about what it changes, heavier, and it wants a panel with an edge |
| Alert | Tinted in its tone, like a soft button | The page's gray with a bar of the tone at its edge: quieter, and easier to miss |
| Breadcrumb | A caret between the places | A slash: reads as a path, but it is a character, and the guide keeps separator characters out of the interface |

Bryant answered "Do what's best" to an offer of `go` for the pick on all three. So the build takes the line under a tab, the tinted alert and the caret. The other way in each row stays here as the record of what was turned down. Nothing in "What changes in what already ships" was turned down either.

The calls Claude made are listed at the end.

## What changes, and for whom

| Who | What they get |
|---|---|
| Someone writing a status label | `<span class="badge tone-pandan">Live</span>`. Today it is a line of eight utilities that only works in dark. |
| Someone writing a form | `checkbox`, `radio` and `toggle` on the native input, `select` on a wrapper, and `field` for the label and the words under it. Today each is ten to thirty utilities and an SVG. |
| Someone building a screen with views | Tabs that take arrow keys, with no library. |
| Someone showing data | A table class with sorting marks and a chosen row. |
| Someone telling the user something | An alert that stays, and a toast that leaves, in one call. |
| Someone showing a wait | A progress bar, a meter and a skeleton, on the native elements. |
| Someone building a keyboard app | A command palette: the site's search, as classes and a script any app can use. |
| Someone adding motion | Four named ways to enter and leave, which already stand still for a person who asked for less motion. |
| Someone using a phone | Controls big enough for a finger, without the app sizing them by hand. |
| Someone looking a component up | A demo they can change, with code that always matches it. |

## What changes in what already ships

Dark apps keep their look, apart from this list. Each is drawn in the pages above.

| Change | Where it shows | Why |
|---|---|---|
| The chosen row of a menu takes the selection tint. The row under the pointer keeps the plain fill. | `apps/ai`'s model list and palette, and the menu of copy formats in the site's phone dock. Pith's lists already wrote the tint by hand, so they stay as they are. | Today both rows look the same. Three apps wrote the tint themselves, each spelled differently. |
| A row that is a disabled native button looks disabled. | One list: a disk map's items as a screen reader reaches them, which shows only while focus is in it. It is in Pith's disk map too. | The class only styled `aria-disabled`. |
| Under a finger, a row in a stack is 44px tall, and a control that stands alone takes a 44px target around it and keeps its look. | Every app, on touch screens only. | The site already added this by hand to each control. The guide's rule is 44px, and the recipes sized by the window's width, not by the pointer. |
| The raised part of a segmented control slides to the next choice. The line under a tab does too. | The site's theme switch and copy format. Only in browsers with anchor positioning. | It shows where the choice went. It needs no script, and older browsers move it at once. |
| A toggle's knob is a quiet gray when it is off and dark when it is on. The recipe's was white in both. | The site's Forms page. No app uses the recipe. | Both colors are now roles. A light knob from the palette is 2.9:1 on the accent, under the 3:1 a mark needs, and the recipe's pure white is not in the palette. The dark knob is the color of a primary button's label, as the check mark is. |
| `apps/ai`'s toasts are floating surfaces with the menu's corners. Its palette gains a scrim and a line of keys, and opens in the middle of the window. | `apps/ai` | They become the theme's own pieces. The palette today can open off screen in a scrolled chat. |
| `apps/www`'s page fades out when a link is pressed. | `apps/www` | It was written to and never did: the entering animation held it visible. |
| The current place in Pith's web trail is plain text in the foreground color, where it was a blueberry tint. | `apps/storage`, the web app only | It becomes the theme's breadcrumb. |

Pith's disk map, which ships inside the Mac app, must look the same as today, pixel for pixel, apart from the disabled rows of that one list. Outside's site must too, with no exception.

### Small shifts when an app takes a class

An app that moves onto a class keeps its own size and shape with a utility where one line does it: a banner's square corners, a 28px button. It takes the class's colors, since those are roles and follow the appearance. That shifts each of these a little. The build pictures each before and after, and its report shows them.

| Where | Today | On the class |
|---|---|---|
| Pith's web banners | A 10% fill, with words at the fruit's 100 | `alert`: a 16% fill, with words at 200. The icon stays in the ink. |
| Pith's web note under the map | A well | A neutral `alert`: the field's fill and a ring |
| Pith's web stat badge | A small capital label on a card tone | The neutral `badge`, as on the Mac |
| Pith's web dialog error | A 10% fill with grape corners | A critical `alert`: a 16% fill with lychee corners |
| Pith's web share bars | A track in the card tone | `meter`: a track in the field's fill. It stays 6px. |
| `apps/www`'s three links | A full underline, and words that lighten under the pointer | `link`: a line at 40% that strengthens under the pointer |
| `apps/domains`'s error line | `lychee-300` | `field-error`: the critical role, `lychee-400` |

## Not in this project

- Components for React, or for any framework. The programme chose classes and native HTML.
- A date picker, a data grid, a rich text editor. They stay recipes that name a library.
- A tooltip that places itself, or a menu inside a menu.
- The Mac's own pieces. Pith's badge, skeleton and capacity bar move to a Swift package in project 6. The web classes here are drawn to match them.
- Moving `bruhs-ai`'s two sites. That repository vendors a copy of the stylesheet and is refreshed by hand after a release.
- Motion in Outside, or dither effects. Section 19 of the guide keeps those.

## What would make this a failure

- An app keeps its own toast, palette, badge or banner after this ships.
- A control that only works with the script, where HTML could have done it.
- Something moves for a person who asked for reduced motion.
- A tone that can't be read in light or with increased contrast.
- A component that reads as a stock Tailwind one: a shadow, a default radius, a color that is not a role.
- The stylesheet grows for a site that uses none of it.
- Pith's disk map changes, or its checks go red.

## Motion

### Four named pairs

A named animation is one class. Each way of entering has a way of leaving, and leaving is entering in reverse, sooner.

| Pair | What moves | Use for |
|---|---|---|
| `animate-fade-in`, `animate-fade-out` | Opacity alone | Something that appears in place: a tooltip, a row that has loaded, a page |
| `animate-rise-in`, `animate-rise-out` | Opacity, and 8px up from below | Something that comes from the bottom edge: a toast |
| `animate-drop-in`, `animate-drop-out` | Opacity, and 8px down from above | Something that opens under its button: a menu, a banner |
| `animate-pop-in`, `animate-pop-out` | Opacity, and a scale from 0.96 | Something that opens over the page: a dialog, a palette |

Entering takes `duration-standard`, 250ms, on `ease-entrance`. Leaving takes `duration-fast`, 150ms, on `ease-exit`. Both keep their last frame, so something that has left stays out of sight until it is removed.

A named animation takes `duration-*` and `ease-*` as a transition does: `animate-fade-in duration-bloom` fades in over 600ms. It reads the two variables those utilities already set, `--tw-duration` and `--tw-ease`. This was checked against Tailwind 4.3.4 in the live page. Those are Tailwind's own names, so a browser test holds them.

The distance and the scale are two variables, `--motion-distance` and `--motion-pop`, so a component and a utility can't drift apart. The dialog already opens from 0.96.

### How leaving works

Entering is easy: the class is on the element when it appears. Leaving needs the element to stay until its animation ends. There are three cases.

| What leaves | How |
|---|---|
| A native `dialog` or `[popover]` | The component's own transition, as `dialog` has today. No script. Older browsers close it at once. |
| Something the script removes, such as a toast | The script marks it `data-leaving`, waits for its animation, then removes it. |
| Something an app removes | `await leave(element)` from the script does the same: it sets `data-leaving` and waits. Write `data-leaving:animate-fade-out` on the element. With nothing to play, it returns at once. |

### Reduced motion

With `prefers-reduced-motion: reduce`, no named animation runs. The new state lands at once. That is what the dialog does today, what `apps/www` does, and what Pith does on the Mac, so the rule is one rule.

A loop that says "still working" is the exception. The spinner slows, as it does today. A skeleton and a progress bar with no value hold still, and their words say what is happening.

An author can't forget this: it is inside each utility and each component.

### What moves, and how

| Piece | Motion |
|---|---|
| `dialog`, `palette` | Pop. Unchanged for the dialog. |
| `sheet` | Rises from the bottom edge. Unchanged. |
| `toast` | Rises in, and leaves the same way. |
| `tabs`, `segmented` | The mark slides to the choice, over 250ms. Polish: see below. |
| `checkbox`, `radio`, `toggle` | The mark and the knob ease over 150ms. |
| `disclosure` | Eases open and shut over 250ms where the browser can size to `auto`. Elsewhere it opens at once. |
| `progress` | Its fill eases to a new value. With no value, a part crosses the track every 1.2s. |
| `skeleton` | Breathes: one second each way, as Pith's does. |
| `popover`, `tooltip`, `menu-item` | Nothing new. A menu stays immediate, as the guide asks of frequent actions. |

## Tones

A tone is a fruit as four colors, each with a value for dark, light and the two increased-contrast appearances.

| Variable | What it is | Floor |
|---|---|---|
| `--tone-soft` | A soft fill: the fruit's 500 at 16% in dark and 14% in light | |
| `--tone-soft-text` | Text on that fill: 200 in dark, 800 in light | 4.5:1 on the fill, over every surface |
| `--tone-ink` | Marks, links and outlines on a plain surface: 400 in dark, 700 in light | 4.5:1 on every surface, and 3:1 on its own soft fill |
| `--tone-ring` | The ink at the strength of a soft button's ring, so increased contrast strengthens it | |

A class sets them: `tone-lychee`, `tone-persimmon`, `tone-durian`, `tone-pandan`, `tone-blueberry`, `tone-mangosteen` and `tone-dragonfruit`. Four more are named for what they mean and are the same values under another name: `tone-accent` is persimmon, `tone-normal` pandan, `tone-warning` durian and `tone-critical` lychee. With no tone class a component is neutral.

`badge`, `alert`, `link`, `progress`, `meter` and a toast's icon read them. An app can too, as in `bg-(--tone-soft) text-(--tone-soft-text)`.

The ink is for a plain surface. Words on a tone's own soft fill take the soft text: there the ink is only held to a mark's 3:1, and it is 4.0:1 at its lowest. So an icon in an alert takes the ink, and a link in one takes the alert's own color and keeps its line.

The rule holds for every fruit but four, and [tones.mjs](2026-11-26-motion-and-components/tones.mjs) measures all of them. Run it to see each pair's contrast on each surface.

| Fruit | Leaves the rule | Why |
|---|---|---|
| Lychee | Its soft fill in light is 12% | It is the danger role's value, so a soft danger button and a critical badge match |
| Persimmon | Its soft text in light with increased contrast is 950 | It is the accent role's value |
| Durian | On light its ink is 800 and its soft text 900 | It is the lightest fruit. The warning role already does this |
| Dragonfruit | In dark its ink is 300 | Its 400 is 4.04:1 as text on a floating surface |

Persimmon and lychee come out equal to the accent and danger roles that `btn-soft` and `btn-soft-danger` use today.

The tones live in `src/lib/semantic.ts`, beside the roles, and the same generator writes them. The token check holds every pair in the table above, in all four appearances.

## Components

Every class reads its state from native attributes and ARIA, as `segmented` and `menu-item` do. Every color is a role or a tone. The markup below is the whole of what an app writes.

### Classes that were recipes

**Badge.** `badge`, with `badge-outline` for a quieter one. One size, in the small label type. An icon goes inside it at `size-3.5`, and the side it sits on takes less padding by itself. Neutral, it is Pith's badge.

```html
<span class="badge">Draft</span>
<span class="badge tone-pandan"><span class="icon-pulse size-3.5"></span>Live</span>
<span class="badge badge-outline tone-persimmon">Beta</span>
```

**Link.** `link` for a text link outside long text, where `prose` already draws the same one. `link-quiet` takes the color of the words around it. A tone gives it a fruit.

```html
<a href="/icons" class="link">Phosphor's</a>
<a href="/privacy" class="link link-quiet">privacy note</a>
<a href="https://bruhs.dev" class="link tone-durian">bruhs.dev</a>
```

**Field.** `field` stacks a label, a control and the words under it, 8px apart. A plain `label` or a `legend` inside it takes the label type. `field-help` and `field-error` are the words under it. An error says what is wrong in words, so it needs no icon.

```html
<div class="field">
  <label for="handle">Handle</label>
  <input id="handle" name="handle" class="input" aria-invalid="true" aria-describedby="handle-error" />
  <p id="handle-error" class="field-error">That handle is taken. Choose another.</p>
</div>
```

**Select.** `select` goes on a wrapper around a native select. The wrapper draws the field and a caret, because a select has no pseudo-element to draw one on. The control inside keeps its own menu, its keyboard and its place in a form. The wrapper shows focus, an invalid value and a disabled control by looking at the select inside it.

```html
<span class="select">
  <select id="accent" name="accent">
    <option>Persimmon</option>
    <option>Pandan</option>
  </select>
</span>
```

**Checkbox, radio and toggle.** One class on the native input. The check is the theme's own `check` icon, in the color of a primary button's label. A checkbox shows a bar when it is partly chosen: write `data-indeterminate` and the script sets it, or set `input.indeterminate` yourself. A toggle is a checkbox with `role="switch"`. Its knob is a quiet gray when it is off, and the color of a primary button's label when it is on. `aria-invalid` gives a checkbox or a radio a critical edge.

`choice` sets a control beside its words. A press anywhere on the row reaches the control. A second line goes in `field-help`.

```html
<label class="choice">
  <input type="checkbox" name="full" class="checkbox" />
  <span>When the disk is nearly full<span class="field-help">Under 10% free.</span></span>
</label>
<label class="choice"><input type="radio" name="look" class="radio" checked /><span>Dark</span></label>
<label class="choice"><input type="checkbox" role="switch" name="background" class="toggle" /><span>Scan in the background</span></label>
```

**The small field.** `input-sm` and `select-sm` sit beside a `btn-sm`. On a touch screen they are full size, since smaller type makes a phone zoom the page.

### New classes

**Tabs.** `tabs` on the list and `tab` on each tab. The chosen tab is the one with `aria-selected="true"`. Tabs that are pages are links, and the page is marked with `aria-current="page"`. A count inside a tab is plain text in the tertiary color. The list scrolls sideways when it doesn't fit.

```html
<div class="tabs" role="tablist" aria-label="Scan">
  <button type="button" class="tab" role="tab" id="tab-size" aria-controls="panel-size" aria-selected="true">By size</button>
  <button type="button" class="tab" role="tab" id="tab-kind" aria-controls="panel-kind" aria-selected="false" tabindex="-1">By kind</button>
</div>
<div role="tabpanel" id="panel-size" aria-labelledby="tab-size" tabindex="0">…</div>
<div role="tabpanel" id="panel-kind" aria-labelledby="tab-kind" tabindex="0" hidden>…</div>
```

The script chooses a tab on a press, and on Left, Right, Home and End, which also move focus. It sets `aria-selected`, `tabindex` and `hidden` on the panels. A disabled tab is skipped. Without the script, leave `hidden` off and every panel shows, or use tabs that are pages. For two to four views in one place, the segmented control stays the choice.

**Table.** `table` on a native table. Rows sit on hairlines, with no stripes. `table-hover` lights the row under the pointer, for rows that open something. `table-compact` is the dense one. A row with `aria-selected="true"` takes the selection tint. Numbers take `text-right tabular-nums` on their cells.

A column that sorts has a button in its heading and `aria-sort` on the heading. The class draws the arrow from that: both ways when it says `none`, up or down when it says which. Sorting the rows is the app's.

```html
<table class="table table-hover">
  <thead>
    <tr>
      <th scope="col" aria-sort="none"><button type="button">Name</button></th>
      <th scope="col" aria-sort="descending" class="text-right"><button type="button">Size</button></th>
    </tr>
  </thead>
  <tbody>
    <tr aria-selected="true"><td>Xcode</td><td class="text-right tabular-nums">38.7 GB</td></tr>
  </tbody>
</table>
```

A wide table goes in a box that scrolls sideways and can take focus: `<div class="overflow-x-auto" role="region" aria-label="Largest files" tabindex="0">`. A table in long text keeps the look `prose` gives it, which is already close. One that carries `table` keeps the class's look there.

**Breadcrumb.** `breadcrumb` on the list. The carets between the items are drawn, so none is written and none is read out. The current place carries `aria-current`. A long name is cut at 15rem.

```html
<nav aria-label="Breadcrumb">
  <ol role="list" class="breadcrumb">
    <li><a href="/">Macintosh HD</a></li>
    <li><a href="/users">Users</a></li>
    <li><span aria-current="page">bryant</span></li>
  </ol>
</nav>
```

**Disclosure.** `disclosure` on a native `details`. A caret is drawn before the words and turns as it opens, as a Mac's does. Several in a `disclosure-group` sit on hairlines. Give them one `name` and the browser keeps one open, where it knows the attribute. No script.

```html
<div class="disclosure-group">
  <details class="disclosure" name="about" open>
    <summary>What counts as a cache?</summary>
    <p>Files an app can make again. Clearing them is safe.</p>
  </details>
</div>
```

**Alert.** `alert` is a message that stays on the page. `alert-title` is its first line. It is neutral unless a tone says what it is. With an icon first, everything after it lines up with the words, so an action sits under them. The icon takes the tone's ink and the words its soft text. Give it `role="alert"` when it appears because something failed, and `role="status"` when it reports something that went well.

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

**Toast.** `toast` is a message that leaves by itself. It floats, so it is a floating surface, and only its icon takes the tone: a tinted fill would let the page show through. `toaster` is the corner they stack in, at the bottom right, and across the bottom on a phone. The script makes both. See [The script](#the-script).

**Progress and meter.** `progress` and `meter` on the native elements, in one look: a 6px track, as Pith's capacity bar is, with a fill in the accent or in a tone. A `progress` with no value has a part that crosses the track. A `meter` given `low`, `high` or `optimum` takes the status colors as the browser judges its value, and the words beside it must say the same. A meter with none of them is a plain share, in the accent.

```html
<label for="scan">Scanning</label>
<progress id="scan" class="progress" value="40" max="100">40%</progress>
<meter class="meter" min="0" max="995" low="700" high="900" optimum="0" value="983">983 GB of 995 GB</meter>
```

**Skeleton.** `skeleton` holds a place while something loads. Size it with utilities. It is decoration: hide it from a screen reader, and say "Loading" once in the region it sits in, with `aria-busy="true"`.

```html
<div class="skeleton h-3 w-2/3" aria-hidden="true"></div>
```

**Command palette.** `palette` beside `dialog`. It is the site's search as classes: `palette-field` holds the icon, the field and the close button, `palette-list` the rows, `palette-heading` a group's name and count, `palette-status` the line for when nothing matches, and `palette-keys` the keys that work in it. The rows are `menu-item`, and a row is any element with `role="option"`. Focus stays in the field and the script presses the chosen row. So a row that should act by itself is a button or a link with `tabindex="-1"`, and a row with a listener of its own can be a div, as the site's are. The row the arrow keys are on carries `aria-selected="true"`.

```html
<dialog class="dialog palette" closedby="any" data-hotkey="k" data-filter aria-label="Commands">
  <div class="palette-field">
    <span class="icon-magnifying-glass"></span>
    <input type="text" role="combobox" aria-expanded="true" aria-controls="commands" aria-autocomplete="list" aria-label="Search commands" placeholder="Search commands" />
    <form method="dialog"><button class="btn btn-ghost btn-sm" aria-label="Close"><kbd class="kbd">Esc</kbd></button></form>
  </div>
  <div class="palette-list" id="commands" role="listbox" aria-label="Commands">
    <p class="palette-heading" role="presentation">Models</p>
    <button type="button" class="menu-item" role="option" id="model-1" tabindex="-1" aria-selected="true">Coconut 4<span class="ml-auto text-label-sm text-fg-secondary">Current</span></button>
  </div>
  <p class="palette-status" role="status"></p>
  <div class="palette-keys" aria-hidden="true">…</div>
</dialog>
```

**Sheet.** `sheet` is the site's phone sheet, moved into the theme as it is: a dialog that sits at the foot of the screen and rises into place. It gains the two things its review left: an edge in forced colors, and a scrim in Safari before 17.4.

### Under a finger

On a coarse pointer the theme sizes its own controls. An app no longer writes `pointer-coarse:min-h-11`, and the guide's rule to size a checkbox by the window's width goes.

| Kind | What happens | Which |
|---|---|---|
| A control that stands alone | Keeps its look. An unseen target 44px tall sits around it. | `btn`, `btn-sm`. `btn-icon` keeps its 48px square. |
| A row in a stack | Grows to 44px, since targets that overlap their neighbors would send a press to the wrong row | `menu-item`, in a palette too, `tab`, `segmented-item`, a `disclosure`'s summary, a `breadcrumb`'s links, `choice` |
| A field | 44px tall | `input`, `select`, and the two small sizes |
| A choice control | 20px, from 16. A toggle is 44 by 24. | `checkbox`, `radio`, `toggle` |

### Polish that newer browsers add

The line under a tab and the raised part of a segmented control slide to the next choice. Each is tied to the chosen item by CSS anchor positioning, with no script and no measuring. A browser without it draws the mark on the item, as today, and moves it at once. The live page shows it, and its check found the mark mid-way and then at rest under the tab.

A popover menu opens under the button that opened it by the same means: the button is its anchor without being named, and near an edge the menu flips to the side with room. The live page's check found it 4px under its button. Where the browser can't, the script places it.

### Without the script

| Piece | Without the script |
|---|---|
| Badge, link, field, select, checkbox, radio, toggle, table, breadcrumb, disclosure, alert, progress, meter, skeleton, sheet | Whole. They never use it. |
| A partly chosen checkbox | Shows unchecked, unless the app sets it |
| Tabs | Every panel shows, if `hidden` was left off. Tabs that are pages are whole. |
| A menu on `[popover]` | Opens, closes on Escape or a press outside, and gives focus back. Tab moves through its rows, where arrows would. It opens in the middle of the window where the browser can't anchor it. |
| Toast | None can be made. One written into the page shows, and stays. |
| Command palette | It can't open. Its commands must also be reachable some other way, which they should be anyway. |

## The script

One file, with no dependencies. It is optional: nothing in the stylesheet needs it. A page loads it once and it listens on `document`, so it works on markup that arrives later and survives a router swapping the page. It acts only on markup that asks for it, so loading it changes nothing on a page that uses none of this.

| It does | For |
|---|---|
| Chooses a tab on a press or an arrow key, and shows its panel | `[role="tablist"]` |
| Moves focus with Up, Down, Home and End, and jumps to a row by its first letter | `[role="menu"]`, `[role="listbox"]` |
| Places a popover menu under its button, where the browser can't | `[popover]` opened by `popovertarget` |
| Filters a palette's rows by what is typed, hides a group with nothing left, and says when nothing matches | `dialog.palette[data-filter]`. A row's own words and its `data-keywords` are searched. |
| Moves through a palette with Up and Down, runs the chosen row on Enter, and marks the row under the pointer | `dialog.palette` |
| Opens and closes a palette on Command K or Control K | `dialog.palette[data-hotkey="k"]` |
| Closes a dialog on a press outside it, where the browser doesn't | `dialog[closedby="any"]` |
| Shows a checkbox as partly chosen | `input[data-indeterminate]` |
| Makes a toast, and queues it | `toast()` |
| Waits for something to leave | `leave()` |

```ts
import { leave, toast } from "@bruhs/theme/script";

const sent = toast("Message deleted", { icon: "icon-trash", action: { label: "Undo", run: restore } });
sent.dismiss();

toast("Couldn't save the scan", { tone: "critical", icon: "icon-warning-circle" });

await leave(row);
row.remove();
```

**Toasts.** Three show at once and the rest wait their turn. A toast stays for 5 seconds, or 10 when it has an action, and `duration` sets another length. Zero keeps it until it is dismissed, and it then has a close button. The clock stops while the pointer or focus is on it, and while the tab is hidden. A critical toast is `role="alert"`, and any other is `role="status"`. The corner is a region named "Notifications". An app can write its own `toaster` to move it, as in `toaster right-auto left-4`. A toast is never the only place for something the person must act on: that is an alert.

**State lives in the page.** The script reads and writes attributes: `aria-selected`, `hidden`, `tabindex`, `data-leaving`. It keeps nothing of its own. After it changes a choice it fires `bruhs:select` on the list, with the chosen item. An app that draws its own rows marks the first one itself, as the site's search does.

**With a framework.** It works beside React, Leptos or Astro, because it never renders. A framework that owns a choice handles the press itself and re-renders the same attributes the script would have written. The arrow keys then move focus and press the tab, which reaches the framework's own handler.

**What it never does.** It does not render components, hold an app's data, fetch, or style anything.

**How big.** The bundle check holds `dist/bruhs.js`, as shipped and gzipped, to 6 KB. The prototype's part of it is the toasts, the tabs, one palette and `leave`, and is 2.1 KB that way with no minifier. Every behavior in the table is wanted. If they don't fit, the limit is raised and the changelog says so. Nothing is dropped without a word.

**How an app gets it.** `import "@bruhs/theme/script"` in an app with a bundler. A page on the compiled stylesheet uses `<script type="module" src=".../dist/bruhs.js">`, which is the same module in one file. It is plain JavaScript with its types beside it, as the icon table is, so nothing has to compile it. Importing it on a server does nothing.

## The site

The site's goal for this project is its third: try everything live.

### A demo you can change

Each demo gains the controls its class has and a switch for the appearance it is drawn in: dark, light or increased contrast. A control swaps a class or an attribute on the demo. The code under it is then read back from the demo itself and colored by one small function that also runs at build time, so the code always says what is on the screen. Without script the demo and its code show as they do today.

A demo of something that enters has a Play button. A control is one line where the demo is declared: a label, the element it changes, and the classes or the attribute it switches between.

### Pages

| Page | Sections |
|---|---|
| Motion | Durations, Easings, **Enter and leave**, Rules |
| Roles | Its sections today, and **Tones** |
| Forms | **Field**, Text input, **Select**, **Checkbox**, **Radio**, **Toggle**, Segmented control, Rules |
| Badges | Soft, Outline, With icons, on the classes |
| **Navigation**, new | Link, Tabs, Breadcrumb, Disclosure |
| **Tables**, new | Table, Sorting, Choosing rows |
| Feedback | **Alert**, **Toast**, **Progress and meter**, **Skeleton**, Spinner, Empty state, Rules |
| Overlays | Dialog, **Sheet**, Menu, as a real one that opens, Tooltip, **Command palette**, Layers |
| **Script**, new, under Start | What it does, how to load it, the keys |

The pages stay grouped, as they are today. Most visits are lookups, search lands on a section, and eight pages scan faster in the sidebar than twenty-five.

The site's own search moves onto the palette classes and the script's keys. It keeps its own index, its copy formats and its rows. The folder of recipes, `src/recipes`, is deleted, and so is the site's own `.sheet` rule. The kitchen sink gains every class, so the Appearance page shows each in four appearances.

## Moving the apps

| App | Moves onto | Deletes |
|---|---|---|
| `apps/ai` | `toast()`. The palette's classes and script. `checkbox` and `field`. Role colors for its inline error. `animate-fade-in` for its entering fades, and `motion-safe:` on the motion that ignores the setting today. | `sonner`, `cmdk`, and Radix Dialog, which only `cmdk` brought |
| `apps/domains` | `field`, `field-help`, `field-error` | `components.json`, a leftover that names files the app doesn't have |
| `apps/storage`, the web app | `alert` for its two banners, its dialog's error and its note. `badge`. `breadcrumb`. `meter` for the share bar. `btn-icon` for Up. | Its `Banner` component and four utility recipes |
| `apps/www` | `animate-fade-in`, `animate-fade-out` and `leave()`. `link` with a tone. | Its `fadeIn` keyframes and rule. The leave fade starts to show. |
| `apps/outside-site` | The theme without its component classes. See [The package](#the-package). | Nothing. It keeps its pixel look. |
| `apps/design` | Everything above | `src/recipes`, `.sheet`, and each `pointer-coarse:min-h-11` the theme now covers |
| Pith's disk map | Nothing | |

Pith's rows are left as they are. `PathRow` and the list beside it are shared with the disk map. They are buttons that say `data-selected` on purpose, and Pith's tests read that attribute. `menu-item` now reads `data-selected` as well, so their own tint matches the class and can go in a later cleanup.

**`apps/ai` drops `sonner` and `cmdk`.** The programme left this to be decided here. It uses two custom toasts and one dismiss, and a palette of eight fixed rows that it already filters itself. The theme's pieces cover all of it. Two things go: a toast can't be swiped away on a touch screen, and three toasts are a plain list where `sonner` fanned them. `sonner` also puts its own stylesheet and a layer above every other on the page, and its motion ignores the theme's tokens. If a replacement falls short in the build, `apps/ai` keeps that library and the report says so.

## The package

- **Version.** 0.8.0.
- **A stylesheet without the components.** `@bruhs/theme/styles/base.css` is the theme with no component classes: tokens, roles, tones, fonts, utilities and icons. `index.css` becomes that file and `components.css`. A site that shares only colors imports the first. Outside's site needs it: it has classes of its own named `link`, `chip`, `label` and `details`, and the theme's new `link` would otherwise land on its links. It also stops paying for classes it never uses. The readers that take tokens from `index.css` follow the block to its new file.
- **Size.** The classes add about 46 KB to an app's stylesheet before compression and about 5 KB after, measured with this design's prototype.
- **Icons a class draws.** The check, three carets and two arrows are drawn on pseudo-elements. The generator writes their masks from the icon table, as variables.
- **The compiled bundle.** `dist/bruhs.css` gains every class, the tones and the eight animations. `dist/bruhs.js` is the script.
- **Roles.** None is new. Pith's generated Swift file must come out byte for byte the same, so the tones are written for the web alone until project 6.
- **The linter.** Three additions. It reports Tailwind's stock animations and a bracketed one, and names the class to use. It reports the old recipes where their utilities appear together: a soft badge's fill and ring, a hand-built checkbox or toggle. It knows the new classes, so none is taken for a slip.
- **The token check.** Every tone pair in [Tones](#tones), in four appearances.
- **The guide.** Section 7 gains Enter and leave. Section 3 gains Tones. Sections 10.11 to 10.17 are rewritten as classes, and the new components follow them. A new section covers the script. Sections 9 and 13 lose the rules the theme now keeps by itself.

## Approaches

**How a component gets its behavior** was settled by the programme: classes and native HTML, with one optional script.

**How motion is named.**

| | Named pairs, one class each | Parts that combine | Motion only inside components |
|---|---|---|---|
| Looks like | `animate-rise-in` | `animate-in fade-in slide-in-from-bottom-2` | No utility at all |
| For | Four names to learn, and reduced motion can't be forgotten | Any motion can be built | Least to ship |
| Against | A fifth motion needs a new name | Three classes for one idea, and raw distances come back | `apps/www` and `apps/ai` keep writing their own |

**Chosen: named pairs.** The guide already rejects raw durations. Raw distances would be the same mistake.

**How a color varies.**

| | A tone class beside the component | A class for each pair | Meanings only |
|---|---|---|---|
| Looks like | `badge tone-pandan` | `badge-pandan`, `alert-pandan`, `link-pandan` | `badge-success` |
| For | One table serves badge, alert, link, progress and an app's own surfaces | Reads like the button classes | Fewest names |
| Against | Two classes | Seven fruits times every component, and none for an app's own piece | Pith's kinds, and `apps/www`'s links, are fruits with no meaning |

**Chosen: a tone class.** The four meanings are tones too, so an app can say what it means.

**How a form control is marked up.**

| | The class on the native input | A wrapper with an SVG, as the recipes are | A native control with only `accent-color` |
|---|---|---|---|
| For | One element. The browser keeps the keyboard, the form and the label. | Any shape | No CSS to keep |
| Against | A select still needs a wrapper | Three elements for a checkbox | The system's shapes, not the theme's |

**Chosen: the class on the input.** A select takes a wrapper because nothing else can hold its caret.

**How tabs work without the script.**

| | ARIA tabs, with panels that show unless hidden | Radio buttons | Links that the script upgrades |
|---|---|---|---|
| For | The markup every framework already writes. Honest to a screen reader when the script runs. | Works with no script | Works with no script, and can be linked to |
| Against | Needs the script to switch | A screen reader hears radio buttons | The page jumps to the panel, and the roles change after load |

**Chosen: ARIA tabs.** Every app that has tabs runs script. Tabs that are pages cover the rest.

## Done when

- Every class is in the kitchen sink and reads in dark, light and both increased-contrast appearances, and in forced colors.
- The token check holds the tones. The bundle check holds the classes, the animations and the script's size.
- Browser tests drive tabs, a menu, the palette and a toast with the keyboard alone, and one checks that no named animation runs with reduced motion.
- With a coarse pointer, a browser test measures every control's target at 44px or more.
- Checkbox, radio, toggle, select, progress, meter and disclosure are looked at in Chrome, Firefox and the system's WebKit. Each draws as designed or falls back to the system's own control.
- `apps/ai` builds and passes without `sonner` and `cmdk`. Its toasts and its palette work by keyboard.
- `apps/storage`'s web app, `apps/domains`, `apps/www` and the site are on the classes, and their local copies are gone.
- Pith's disk map and Outside's site match pictures taken before, pixel for pixel, apart from the one list named above. Pith's Swift token check, native lint and UI audit pass.
- Each of the small shifts is pictured before and after.
- Each new class has its section in the guide, a demo on the site with its controls, and a line in the changelog. Search finds each one.
- The package is 0.8.0 and every app's `check` passes.

## Left to the builder

- How the stylesheet carries the tones. The prototype writes each tone for each appearance, which is 10 KB. Keep it under 3 KB.
- The script's files and inner names, what `bruhs:select` carries, and whether `dist/bruhs.js` is minified.
- How the linter recognizes an old recipe.
- How many plans this is. Three would follow the last project: motion, tones and the recipes; the new components and the script; the site and the apps.
- The site's small function that colors a demo's code.
- Whether an icon inside a badge can take `size-3.5` from the class. Today the icon's own size wins over a component's rule.

## Calls made

| Call | Why | If wrong |
|---|---|---|
| Reduced motion means no named animation, not a short fade | The dialog, `apps/www` and Pith already do this | One line in each utility makes it a fade |
| Leaving is the same name as entering | Nothing to work out: what rose in sinks out | Renaming four utilities |
| A menu opens with no animation | The guide keeps frequent actions immediate | `animate-drop-in` is there for it |
| Tones, and four of them named for a meaning | See Approaches | The meanings are four aliases to delete |
| The chosen row takes the selection tint everywhere | Three apps wrote it by hand | One rule goes back to the plain fill |
| Stand-alone controls keep their look under a finger, and rows grow | Overlapping targets send a press to the wrong row | Buttons grow to 44px too |
| A toggle's knob is gray when it is off and dark when it is on | Both are roles. A light knob from the palette is 2.9:1 on the accent, and pure white is not in the palette | Two declarations |
| The bar of a progress or a meter is 6px | Pith's capacity bar and the web app's share bars are | One value |
| Words on a soft fill take the soft text, and only marks take the ink there | The ink is 4.0:1 on its own fill at its lowest | The tone table gains a second ink for fills |
| An app keeps its size and shape with a utility, and takes the class's colors | A class that bent to each app would be no class. Each shift is listed above. | A shift is held back with one more utility |
| Pith's shared rows are left alone | They are in the disk map, and its tests read their attribute | They move to `aria-pressed` |
| A table in long text keeps the look `prose` gives it | The guide's 21 tables would all change | One block makes them the same |
| A checkbox's edge is the ring at 20%, where the recipe's was 10% | An empty box has to be found. It is still under 3:1, as a field's edge is. Increased contrast raises it. | One value |
| The sliding marks | Cheap, and it fails soft | One block comes out |
| The caret of a disclosure sits before its words | As on the Mac, where Pith lives | It moves to the end |
| A toast stays neutral and its icon takes the tone | It floats over the page, and a soft fill is see-through | A toast takes an opaque tint |
| Toasts sit at the bottom right | `apps/ai`'s are there today | An app moves its own `toaster` |
| Tabs choose as the arrow keys move | The panels are already in the page, so nothing waits | A flag for choosing on Enter |
| `apps/ai` drops both libraries | See Moving the apps | It keeps one |
| Six things the programme didn't name: `meter`, `sheet`, `input-sm` and `select-sm`, `choice`, `base.css`, and a dialog that closes on a press outside | Each has a user today: Pith's share bar, the site's sheet, the site's filter, every recipe's label, Outside's site, and both palettes | Each is one class or one file to leave out |
| The component pages stay grouped | Lookups, and a short sidebar | One page a component |
| Sorting and filtering a table stay the app's | A data grid is not in the programme | Nothing to undo |

## Changed in the build

The first of three plans is built: the stylesheet without the components, the named animations, the tones, the seven recipes as classes, chosen rows and sizes under a finger. These depart from this document or from `proto.css`. Each is open to a no. Those marked "after review" came from a fresh reviewer's pass over the whole plan.

Motion:

- **A fade has keyframes of its own, which move nothing.** The four pairs shared one pair of keyframes, which wrote a place and a size even for a fade. An element with either written, even at rest, is the box its fixed descendants are placed against. A page that faded in moved the bar fixed inside it. After review.
- **An entrance leaves nothing behind once it has ended.** It held its last frame, as a leaving must, and so stayed in effect for good: in Chrome a fixed child of an element that had risen in was still placed against that element. After review.

Tones:

- **A tone is picked by two switches, and is not written out for each appearance.** Every appearance sets `--appearance-light` and `--appearance-more` to 100% or 0%, and a tone mixes its values by them. The switches are 0.5 KB in every stylesheet. A tone a page names is 1.2 KB, and all eleven with `tone-none` are 13.6 KB, or 1.1 KB compressed. This document asked for under 3 KB: a page that names every tone is over that before compression, and under it after. A browser without `color-mix()` gets no tone, and a badge there is neutral.
- **A tone follows the island it is drawn in, wherever its class sits.** A custom property is worked out where it is declared, so a tone set on a section carried the dark values into a light island inside it: light words on a light surface. A tone now holds its own values for each appearance, which hand down unchanged, and mixes them again on every island inside it. After review.
- **`tone-none` takes a tone away.** Everything inside a toned element takes its tone, which is how an alert will color its icon. A part that should be neutral had no way back. After review.
- **No tone reads a role.** The build first wrote a part that equaled a role as that role's variable, which made `tone-persimmon` mean "the accent". A fruit now stays that fruit when an app gives a role another color, and the four meanings are their fruits under another name, as this document says. A test holds persimmon's values equal to the accent roles' and lychee's to the danger roles'. After review.
- **A site that names nothing still carries about 0.9 KB:** the two switches, four keyframes and two variables. The failure list counts any growth for such a site. The switches have to sit in the appearance blocks, which every site gets.

Badge and link:

- **A badge does not thin its own padding beside an icon.** This document says the side an icon sits on "takes less padding by itself". CSS can't see whether bare words come before an icon or after it, so a badge takes `pl-1` or `pr-1`, as a button takes `pl-2`.
- **A link gives its icon no margin either,** for the same reason: the icon takes `ml-1` or `mr-1`. The prototype's rule put the margin on the wrong side of an icon that came first. After review.
- **An outline badge's edge is its tone's ring drawn twice,** about 36% where the prototype had a flat 40%. A flat percentage does not strengthen with increased contrast. This one reaches 75% there.
- **A badge inside a `menu-item` takes the stronger of its colors.** On a highlighted or a chosen row a neutral badge's secondary text is as low as 4.17:1, and an outline one's ink 3.27:1. There a neutral badge takes the row's text color and an outline one its soft text, and the token check holds both, in 900 pairs. After review.

Form controls:

- **The check sits a sixteenth in from the edge of its box,** and it and a radio's dot follow the box when a utility sizes it. The prototype drew the check edge to edge, where its tip met the corner, and fixed both sizes.
- **The small field and the small select are 30px tall,** as `btn-sm` is. The prototype's were 29px.
- **The knob's slide and the check's growing stop for reduced motion,** and fade. The prototype eased both for everyone, and the failure list says nothing moves for someone who asked.
- **The three choice controls print their state.** A browser leaves backgrounds out of a print, and a chosen radio printed as an empty one.
- **A choice is as wide as its words with a mouse, and the whole row under a finger.** A field stretches what it holds, and with a mouse the empty space beside a short choice took a press.
- **A fieldset that is a field may be narrower than the widest thing in it.** One holding something that scrolls sideways was 400px wide in a 120px box.
- **An invalid radio shows its edge, and the group can carry the mark.** To a browser a radio in a group with none chosen is `:indeterminate`, which the prototype's rule ruled out, so the one state a group is invalid in showed nothing. ARIA puts `aria-invalid` on a radio group, so `role="radiogroup"` with it marks its radios too. After review.
- **In forced colors a toggle is a 20px square.** The system draws a box in the middle of whatever room it has, and the 36px track left it off its row's edge. A disabled select and a disabled choice control are grayed there at full opacity, and an invalid select takes the heavier edge.
- **A select keeps a leading icon,** as the old recipe had one: an icon in the wrapper, and `pl-9` on the select.
- **The linter also reports the old select and the old outline badge,** and finds the old toggle by its track, since its wrapper never held `appearance-none`. It reports a badge only where the small label type is set and a toggle only where the track has a width of its own, so a tinted panel and a chip pass, as the guide's opacity pattern says they may. After review.

Chosen rows:

- **`data-selected` marks a row only where it does not say "false".** cmdk writes `data-selected="false"` on every row, and React writes a boolean out as a word. Read by its presence, as the prototype read it, every row of `apps/ai`'s palette took the tint.
- **A destructive row keeps its soft danger fill when it is the choice made.** The prototype's rule gave it the selection tint, where the critical color does not read.

Under a finger:

- **A choice gets its 44px from room above and below its words,** and its control stays on the first line. The prototype centered the control against the whole row, which put a checkbox between the two lines of a choice with a hint.
- **Two small buttons 8px apart share 6px of the gap between them.** What the test holds is that a press on a control lands on that control, on every page, on a phone and on a tablet on its side. The guide says to leave 8px.
- **The site's theme switch stands 8px off its contrast button under a finger.** The button's 48px room reached 2px into the switch, and had before this project.

The apps:

- **`apps/www`'s page fades out one plan early,** on the theme's classes. Its old duration beside the new fade would have cut the page's entrance from 600ms to 250ms.
- **An app that imports `index.css` carries every component class,** drawn or not. Pith's stylesheet is 112 KB where it was 100 KB, and 1.7 KB larger compressed. The failure list asks that a stylesheet not grow for a site that uses none of it. That holds for a site on `base.css`, and not for an app on `index.css`.
- **Pith's disk map is the same picture in the engine it runs in.** Pictured in Chrome it matched after every task. Pictured in the system's WebKit, which is what the Mac app's web view is, it matches too, pixel for pixel at twice the size, in dark and in light. After review.
- **A few pixels at the corners of `apps/domains`' cards differ from before,** by 36 levels of 255 at most. Their geometry and computed styles are the same, and the cause was not found. It can't be seen.

### The second plan

The second of three plans is built: tabs, breadcrumb, disclosure, the table, alert, progress and meter, skeleton, the sheet, toast, the command palette, the marks that slide, and the script. These depart from this document, from `proto.css` or from the plan. Each is open to a no. Those marked "after review" came from a fresh reviewer's pass over the whole plan.

Tabs, breadcrumb and disclosure:

- **The line under the chosen tab is the accent, not the accent fill.** The fill is a button's color and is 2.46:1 on a light panel, under the 3:1 a mark needs, and increased contrast does not raise it. The accent is 5.0:1 or more in light and 6.0:1 or more in dark.
- **Under a finger a breadcrumb's link gets its 44px from room above and below its words.** The prototype made it a flex box, which draws no ellipsis: a long name would have been cut with none on a phone.
- **In forced colors the tab list keeps its line,** as a border in the text color. Its hairline is a shadow, and forced colors drop shadows.
- **A disclosure's caret turns at once for someone who asked for less motion.** The prototype eased it for everyone.
- **The breadcrumb in the guide and on the site reads Macintosh HD, Library, Caches.** This document's example ended in a person's name, and both are public.

The table:

- **A heading set right is found by the utility on it,** `text-right` or `text-end`, read as an attribute. A class selector would have made a Tailwind utility one of the theme's own names.
- **A row's own heading, a `th` in the body, reads as the row's first cell** at medium weight. The prototype had no rule for it, so it took the column heading's look.
- **The button in a heading that sorts takes room 44px tall under a finger,** as `btn` does. This document's list of sizes under a finger did not name it.
- **A heading that sorts sits on the line of the others.** As the prototype had it, a heading set right sat 2.5px high in a row 5px taller.
- **A caption starts where the cells' words do,** 12px in. The prototype set it flush with the table's edge.
- **A `choice` with no words is 44px under a finger.** With a box alone it was 43.5px.
- **A box that scrolls a table needs a place in the Tab order only where nothing in the table takes focus.** This document gave every such box one. A number keeps its unit with `whitespace-nowrap`.

Alert, progress, meter and skeleton:

- **A bar's track takes no image.** Firefox paints a gradient of its own under a meter.
- **The parts inside a bar are as tall as the bar.** The prototype held them at 6px, so a bar made taller by a utility was half filled in Chrome and WebKit. Chrome lays a meter's inside out as three rows, so the class makes it one row.
- **In forced colors a bar has an edge, and its fill is the system's highlight.** The prototype only outlined a bar: in Chrome a progress then showed nothing, since a fill is the canvas color there.
- **The part that crosses a progress with no value fades at its ends.** The prototype's was cut square inside a round track.
- **A bar eases to a new length only for someone who has not asked for less motion.**
- **Only an element with an icon's class is taken for an alert's icon.** A spinner or a picture first gives one column.
- **A skeleton's region is marked busy and claims no live region.** A busy live region holds its announcements back.

The sheet and the polish:

- **A sheet is never taller than the window less 32px.** The site's own had no ceiling, and a sheet with a long form would have run past the top of the screen.
- **Where the raised part of a segmented control slides, only the pressed item gives up its own raised look.** The prototype cleared every item's.
- **A popover shown by a script alone, with no button that opened it, opens at the top left corner of the window** where a browser can anchor, 4px down. It has nothing to be placed by, and the class's rule has taken the browser's own centering away. The guide says to write `position-area: none` on such a popover, and on one an app's own script places, and the changelog lists the change. After review: this line first said it "sits where it is written".

Toast and the command palette:

- **Toasts go where they can be reached.** A fixed box sits under an open dialog's scrim, so the corner toasts stack in is a popover, in the top layer. While a dialog is open over the page, everything outside it is out of reach of a press and of a screen reader, so toasts are then in a corner inside that dialog: the dialog's own `toaster`, or one the script makes there, which stands where the page's does and is gone when it empties. When the dialog closes, or a framework takes it away, they come back to the page's corner. A toast comes along when a router swaps the page, too. After review: the build first drew a toast over the dialog from outside it, where it was silent, could not be pressed, and did not stop its clock under the pointer.
- **A palette is as wide as a browser lets any dialog be:** 352px on a 390px phone, where this document's `100% - 2rem` would be 358px.
- **The palette's close button says Esc where there is a key for it and shows a cross under a finger.** This document's markup had the key alone.

The script:

- **A toast's `tone` is the tone's class:** `tone: "tone-critical"`, where this document's example writes `tone: "critical"`. Tailwind writes a tone's rule only where it reads the class whole in the app's own source, and it never reads the theme's script.
- **The file a page loads, `dist/bruhs.js`, is the module without its comments.** As written it is over the limit: 8.7 KB compressed, and 5.2 KB without them. The limit stays at 6 KB and the source keeps its comments. The build leaves out whole lines of comment and stops at anything it cannot be sure of.
- **The script takes a `toaster` for the corner only where it is fixed to the window.** One set in the flow of a page is there for show, as the site's kitchen sink has.
- **A status's words reach a screen reader 100ms after its toast is added,** so that it has a change to say. An alert's are there at once. This is the known way to have a status read out, and it has not been heard with a screen reader.
- **The close button of a toast that stays is named "Dismiss", or what the toaster's `data-dismiss` says.** An action that throws still takes its toast away, and a duration that is no length of time stays.
- **`leave()` waits no longer than the animations last,** and not for one that never ends. In a page nobody is looking at the clock for animations stands still, and a leaving never finished.
- **A press an app prevents chooses no tab,** and a press on the chosen tab says nothing. In a tab list that reads right to left, Left goes forward.
- **The script places only a popover that carries `popover` and was opened by a button,** keeps it out of sight until it is placed, and moves it with its button.
- **Where the script closes a dialog on a press outside, it asks first** with a `cancel` event an app can refuse, and a drag that ends on the scrim is no press.
- **A letter jumps to a row only when no field has focus.** Up and Down from a field inside a menu go to the rows.
- **Opening a palette empties its field only where the script filters it.** A palette whose app draws its rows keeps its field, since a framework owns what is typed. The script keeps a row marked as those rows change, where this document leaves that to the app.
- **Enter presses the marked row only from the field,** the pointer marks a row only when it has moved and is not a finger, and a press on a row that can't be used does nothing.

The site:

- **The demo palette asks for no key.** The site's search has Command K until the third plan moves it onto the palette.
- **The site writes its own `toaster`,** clear of the dock on a phone and of the key bar on a desktop.
- **A demo can print the script it runs,** with a button to copy it. A test holds each printed `toast()` call to the page's own.
- **The Script page's three lists are rows, not tables.** They line up in columns on a wide window and stack on a phone, where a table of sentences had to be scrolled sideways. Each row of what the script does links to the section that shows it.
- **The Sheet demo closes on a press outside,** with `closedby="any"`, so that behavior is shown somewhere.
- **A demo's preview and the kitchen sink hold the layers inside them.** A menu set in the flow for show passed over the sticky header as the page scrolled.

Sizes:

- **Pith's stylesheet is 135 KB where it was 100 KB before this project,** and 4.7 KB larger compressed. Outside's site, on `base.css`, is the size it was.

After review, beyond the lines marked above:

- **The script moves and shows only a popover it placed itself.** It re-placed any popover that had a `top` of its own when the page scrolled, and took any popover an app had hidden for one it had hidden, in every browser.
- **A key and a press pass by what is not drawn.** A tab or a row that a class hides was chosen by the arrow keys, since only the `hidden` attribute was read.
- **A menu takes focus only when its button opened it,** and not when focus is already inside it. A list an app showed under a field took focus out of the field.
- **A palette's row closes the palette whoever else took the press,** such as a router's link. Enter that ends a word being composed presses no row.
- **`data-indeterminate="false"` marks nothing,** as a framework writes a false value out.
- **F8 moves focus to the newest toast's button, or to the corner.** A toast's action took 76 presses of Tab to reach on the site's Feedback page, for a toast that lasts 10 seconds.
- **What sits inside an element marked `data-bruhs="off"` is left alone.** The script acts on any tab list, menu or list by its role, which this document's design asks for and which also reaches another library's own. The guide said it "acts only on markup that asks for it".
- **A palette is a column while it closes.** The column and the height were held to `[open]`, and a dialog stays drawn while it fades out.
- **What a disclosure holds is set by a rule that weighs nothing.** A button or a badge set straight inside one lost its padding and its color to the rule for the disclosure's words.

### The third plan

Every decision the three builds took, and every finding their reviews left for later, is listed as it was written in [the rulings](2026-11-26-motion-and-components-rulings.md).

The third of three plans is built: demos that can be changed and that print the code on the screen, the site's search on the palette and the script, `apps/ai` off `sonner` and `cmdk`, `apps/storage`'s web app, `apps/www` and `apps/domains` on the classes, and every shift pictured. These depart from this document or from the plan. Each is open to a no.

The pictures are in [shifts](2026-11-26-motion-and-components/shifts/index.html): each row of [What changes in what already ships](#what-changes-in-what-already-ships) and of [Small shifts when an app takes a class](#small-shifts-when-an-app-takes-a-class), before and after, and three shifts this document did not list.

A demo you can change:

- **A demo's code is colored as the build's highlighter colors it, run for run.** This document asks for one small function. A test holds every demo's code to the highlighter's own output, so a demo's code and the guide's look the same whichever colored them. What an `on…` attribute holds is colored as a call, and two attribute names side by side stay two runs: joined into one, a letter moved by a fraction of a pixel, since a browser shapes each run by itself.
- **A demo the page keeps moving keeps the code it was written with.** The Dither page turns its level meter every few hundred milliseconds, and code that followed it never held still to be read or copied.
- **With script off a demo's strip of controls takes no room.** The site keeps a control that needs script in its place, out of sight, so nothing moves when script runs. Under 46 demos that would be 46 empty bands.
- **A switch that goes off puts each thing back as it was written.** The one checkbox written disabled is still disabled after Disabled is turned on and off.
- **A demo's own appearance is a theme and a contrast on its preview,** which then paints that appearance's canvas. None of it is in the code, and until a demo is given one its strip shows the page's.
- **The Tone control changes an alert's class and leaves its role.** A control swaps one thing, so the code can show a warning that is still `role="alert"`.

The site's search:

- **What the search does when it opens follows the dialog's `open` attribute,** by an observer. A dialog's `toggle` event is new in browsers.
- **Command K pressed again closes the search, and with Shift held it no longer opens it.** Both are how the script treats any palette's key.
- **A row of the search keeps its 44px on a phone by taking the row's own padding away,** since it holds a 44px link to its page.
- **Three things changed to the eye.** With nothing found, the line of keys says Enter opens, where it kept what it said for the results typed past. In forced colors the marked row's edge is the system's highlight at 2px, and the field has no box round it. The words at the end of the line of keys sit a pixel or two closer.

The site's own pages:

- **A code block in the guide's own words has a button that copies it,** drawn as a snippet is, with a label that says what the code is. This document did not ask for it. Each block is 38px taller, and its code starts 16px in where it started 20px in.
- **Every key the keys dialog draws as a sign says its name to a screen reader:** the arrows, Command, Control, Escape, Slash, the brackets and the question mark. The Script page says them in the same words. None of it has been heard with a screen reader.
- **The keys dialog's checkbox is the theme's,** in a `choice`, where it was the system's box. It was the one control the site still drew by hand.

`apps/ai`:

- **The palette's open state lives in the dialog.** The store the mascot reads follows the dialog's `open` attribute, and React never writes it, so nothing it renders works against the script.
- **The model in use is a row that can't be chosen and ends in the word Current,** where it was bold with a highlight.
- **The first screen enters by `animate-fade-in`, with no script.** It was written invisible and waited for React to show it.
- **The ring of a message with an error is the critical role at rest and under the pointer,** where it was one lychee shade at rest and a lighter one under the pointer.
- **The settings panel keeps its small type.** On `field` and `choice` its label and its checkbox's words had grown from 12px to 14px and turned to the foreground color, larger than the list they sit under. This document's rule is that an app keeps its own size with a utility. Found by picturing the panel against the project's start, and put back. The checkbox is the theme's: 16px where the system's was 13px.

`apps/storage`'s web app:

- **Where the map stands in the trail is words, not a button,** marked `aria-current="location"`. A person who pressed the last crumb to clear what was chosen can no longer.
- **The two banners are 4px taller and keep their square corners.** The padding is the class's.
- **The engine's label reads Bulk or Standard,** where it was the engine's own code set in capitals.
- **The strip of figures is 4px shorter, and its four figures stand on one line.** The old label made its row taller than the other three, so Scan time's figure stood 4px lower. A badge is taller still, so it takes none of the row's height. Where the banner of skipped folders shows under the strip, it grew by the same 4px, so everything below sits where it did. Where it does not, everything below sits 4px higher.
- **Three tinted tiles that hold an icon are tones.** Each wrote 10% or 15% of its fruit by hand, with the icon at 300. A tone's fill is 16% and its ink 400.
- **The page of a finished scan is tested by reading its source.** Its map asks for a window, so it can't be rendered in a test. It was looked at through a harness that serves the page in a state.
- **`apps/domains` and `apps/www` had less to move than the table says.** Both took their classes in the first plan. This one moved the three links and deleted `components.json`.

Pith and the shifts:

- **Pith's disk map in the system's WebKit is compared with a picture of the page from before taken the same day.** The picture taken at the project's start no longer matches on this Mac, for the old page and the new one alike: the sizes sit 10px further in, as when the system shows scroll bars that take room. Taken the same day, the two pages are the same pixel for pixel, in dark and in light. In Chrome all eight pictures match the first ones.
- **Pith's UI audit was not run.** It runs on the Mac app after a build, and the build compiles the scanner, which held uncommitted work. Nothing under `apps/storage/native` changed in this project, and the Swift token file is byte for byte the same.
- **Two rows of the list are motion, and are shown as moments held still.** The marks that slide moved at once before, so there is no before. The landing page's fade never ran: a tenth of a second after a press the old page had `data-leaving` set and a strength of 1.

Sizes:

- **Pith's stylesheet is 134.7 KB,** 143 bytes less than after the second plan, since the web app names fewer utilities. Outside's site is the size it was, and matches all 18 of its first pictures.

After review:

- **A popover the script placed takes its placing off when it closes.** In a browser without anchor positioning, a menu kept the place the script had worked out after it closed. The site's demo then printed and copied it, so a pasted menu opened where the site's had, 1,700px down a page.

