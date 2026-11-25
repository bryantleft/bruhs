# The site's new shell

**Status:** Approved by Bryant on 2026-11-25. The phone's dock is Claude's pick of three and waits for his word · **Updated:** 2026-11-25 · Project 2 of [Bruhs: a complete design system](2026-11-24-bruhs-complete-system-design.md)

Rebuild `apps/design` around one shell, so that anything in Bruhs can be found in one keystroke and copied in the format you need, in dark and in light. Every current page moves into it. No page's subject changes.

The merged page is drawn in [site-merged.html](2026-11-24-bruhs-complete-system/site-merged.html), built with the real theme. It joins the three directions compared on 2026-11-24: the three columns of Reference, the bands and titles of Specimen, the keys of Console.

## What changes, and for whom

| Who | What they see |
|---|---|
| Someone looking a thing up | Search over every page, section, token and class. A contents list and heading links on every page. Previous and next at the foot. |
| Someone copying a token | One format control: class, variable, value, hex or Swift. A click copies in that format and shows the others. |
| Someone on a keyboard | A filter on every page of tokens, arrows between rows, Enter to copy, and a bar that always shows the keys. |
| Someone who wants light | A theme switch. The whole site renders in dark, light and increased contrast. |
| Someone on a phone | The same pages, steered from a dock under the thumb, with every target at least 44px. |
| A coding agent | Plain text for each page, at the page's address plus `.md`. `/llms.txt` stays the whole guide. |
| Someone sharing a link | A description and a card for every page. |

## Not in this project

- New components, or playgrounds for them. Project 4.
- The icon set and its browser. Project 3. The shell leaves room for both in search and in the page list.
- Rewriting what pages say. Prose moves as it is. The only new pages are the six listed under [Pages](#pages), and they are rendered from the guide.
- Full-text search of prose.
- Fallback fonts with matching metrics. Project 3. Until then, text may rewrap once when its font arrives.
- Anything in Pith. Its Swift file is not regenerated.
- Browser tests in `check`. The passes under [Done when](#done-when) are run once with local browsers, as project 1's were.

## What would make this a failure

- A lookup takes longer than it does today.
- The site breaks the rules it documents: a size outside the type roles, a raw neutral, a shadow.
- A page reads badly in light because a demo was left on dark-only colours with no island around it.
- The same sentence, value or snippet is typed in two places again.

## Layout

Three columns from `xl`, under a header, over a bar of keys.

| Part | Holds | Width | Shows from |
|---|---|---|---|
| Header | The Bruh and version, search, Agents, Changelog, the theme switch | Full | `lg`. Below that, see [On a phone](#on-a-phone) |
| Sidebar | The page list, in groups | 232px | `lg`. Below that the pages are in the dock's sheet |
| Page | The page | The rest | Always |
| Contents | The page's sections, then Copy for an agent and View as Markdown | 224px | `xl`. From `lg` to `xl` it is a closed disclosure under the page's lead. Below `lg` it is the second tab of the dock's sheet |
| Key bar | The keys that work here, what Enter will copy, the copy format and the theme | Full, 36px | `lg`, on a device with a fine pointer |

The shell is capped at 96rem and centred. The sidebar and contents scroll by themselves and stay put while the page scrolls. The sidebar and contents each have a hairline on their inner edge, so the page sits between two rules.

The pages sheet, search and the list of keys are native `<dialog>` elements, which trap focus and close on Escape without script of their own.

### On a phone

Below `lg` nothing sticks to the top. A page opens with the Bruh and the version, then its title.

A dock floats at the foot of the screen. It is one pill with three parts: the page's name, which opens the pages; search; and, on a page of tokens, the copy format, which opens a short menu. It is the key bar's place and job on a phone.

The pages open as a sheet from the foot. It lists every page in two columns under its groups, so the whole site fits with little scrolling, and it ends with Agents and Changelog. A second tab lists this page's sections. The theme switch and the contrast toggle sit at the sheet's foot.

The dock keeps clear of the home indicator and hides while a text field has focus. The page leaves room for it at its end. With script off, the page's name in the dock is a link to the same list of pages at the foot of the page.

Three versions were compared on 2026-11-25 and are kept in [phone-bar.html](2026-11-24-bruhs-complete-system/phone-bar.html). The other two were a search field as the top bar, and a header of two rows with the page's contents in the second.

### Page kinds

| Kind | Used for | Title | Leads with |
|---|---|---|---|
| Specimen | Foundations and Brand | `text-display-lg` | The scale itself, drawn large and wall to wall |
| Component | Components | `text-display-sm` | The first demo. No bands |
| Guide | Pages rendered from the guide | `text-display-sm` | Text |

Titles and band names use the theme's display roles. Specimen's mockup had a 176px title, which no role allows. The largest role is 72px, and the site keeps to it.

### Bands

A scale is a band: its eleven shades side by side, 104px tall, filling the page column from rule to rule. The scale's name sits on the light end in `text-display-sm` and its use on the dark end. Bands show the raw palette, so they look the same in every theme.

Below `sm` a band folds into two rows, 50 to 500 and 600 to 950, so every shade stays at least 44px wide.

Other specimen pages lead with their own scale in the same spirit: families set large on Typography, corners drawn large on Radius, curves on Motion. Their tables follow as rows.

### Rows

A table of tokens is a list of rows in one type size, so columns line up. A row is a button. Roles, the type scale, radii, spacing, durations, easings and layers are all rows.

## Pages

Addresses stay as they are. Icons moves from Components to Foundations. Roles moves off the Appearance page onto its own, since roles are what a themed app copies. Six pages are new and rendered from `AGENTS.md`, so setup, accessibility and writing each have a page and no second copy of the words.

| Group | Pages |
|---|---|
| Start | Overview, **Get started**, **Principles** |
| Foundations | Colors, **Roles**, Appearance, Typography, Icons, Radius, Spacing, Elevation, Surfaces, Motion |
| Components | Buttons, Forms, Badges, Overlays, Feedback, Code |
| Guidelines | **Accessibility**, **Responsive**, **Writing**, **Native Mac apps** |
| Brand | Logo, Dither |
| Header | Agents, **Changelog** |

Bold pages are new. Changelog renders the package's `CHANGELOG.md`, with a link on each version. The version in the header links to the newest.

A page built by hand ends with the guide sections it covers and does not already present, rendered from the guide. Colors gains Utilities, Tones and Opacity that way. So every section of the guide can be read on the site.

Agents stops holding the whole guide, since each section now has a page. It keeps the button that copies the guide and the link to `/llms.txt`, and lists the guide's sections with a link to each one's page.

Overview keeps its tiles for Foundations, Components and Brand, with new ones for Roles and Dither. It lists the Start and Guidelines pages as links. Each name and line comes from the page list.

### One page list

One file lists every page: address, name, group, kind, one short line, the guide sections it covers and its sections in order. Everything that names a page reads it. A page's longer lead, which may hold code and links, stays in the page.

| Reads the list | For |
|---|---|
| Sidebar, Overview tiles, previous and next | Names, order, the one line |
| Page head | `<title>`, the description, the card |
| Section headings | Each heading's text, id and link |
| Contents | The list of sections |
| Search | Pages and sections |
| The `.md` endpoint | Which guide sections make a page's plain text |

A page writes a section by its id. The build fails when a page renders a section the list lacks, or lacks one the list names.

## Copying

A click, tap or Enter on a token copies it in the current format. It marks the token, announces the copy to screen readers and, for a shade, opens it.

An open shade sits under its band. It lists every format with a copy button each, how the shade reads as text on the dark and the light canvas, and the roles that use it. One shade is open at a time. Escape closes it.

| Token | Formats |
|---|---|
| Palette colour | Class, Variable, OKLCH, Hex, Swift |
| Role | Class, Variable, Swift |
| Radius, duration | Class, Variable, Value, Swift |
| Easing | Class, Variable, Value |
| Font family, layer | Class, Variable |
| Type role, spacing pattern | Class |
| Component class | Class. Its demo copies as HTML |

Swift is offered only where the generated Swift file has one name for the token. It has none for the `orb` radius or for an easing. This project adds no variables and no Swift names.

The format control sits in a toolbar under the page's lead, beside the filter. The toolbar sticks under the header from `lg`. On a phone the format is in the dock, and the toolbar holds the filter alone. The choice is kept in the browser. OKLCH and Value are one choice under two names.

A page that lacks the chosen format copies as Class and leaves the choice alone.

Class copies the commonest utility: `bg-` for palette colours and surfaces, `text-` for text roles, `border-` for the hairline.

A copy value is never cut short. Where it does not fit beside its label, it wraps under it.

## Keys

| Key | Does |
|---|---|
| `⌘K` or `Ctrl K` | Opens search |
| `/` | Moves to this page's filter. On a page with nothing to filter, opens search |
| Arrows, `Home`, `End` | From the filter or a row, move to the next row or shade |
| `Enter` | Copies the row or shade in the current format |
| `F`, `Shift F` | Next and previous copy format |
| `T` | Next theme: dark, light, system |
| `[`, `]` | Previous and next page |
| `?` | Lists the keys |
| `Escape` | Closes what is open. In a filter, clears it |

Arrow keys move focus only once focus is in a filter or on a row. Anywhere else they scroll the page, as they do now. This is the standard grid pattern, so a screen reader announces it as one.

Single keys never fire while typing, with a modifier held, or while focus is inside a demo. A switch in the list of keys turns them off, and the choice is kept. `⌘K` always works.

Console's `G` to go to a page is dropped. Search does it.

The filter narrows the page's rows and shades to those whose name, value or use matches. It shows a count. A band with no match is hidden.

## Search

Search covers names: pages, sections, tokens and classes. Icons join in project 3 as a second file, fetched only when a search needs it.

| Question | Answer |
|---|---|
| What is indexed | Every page and section from the page list. Every colour, public role, radius, duration, easing, type role, family and layer from the token file. Every class in `components.css` |
| How it is built | One JSON file, written at build time from that data. No pass over the built HTML, so it is the same in dev |
| What a record holds | Kind, name, other strings to match (variable, hex, utility), a hint, an address with its anchor, and for tokens and classes the copy value in each format |
| How it is fetched | On the first sign of intent: focus or hover on the search button, or `⌘K`. About 450 records, under 30KB compressed |
| How it matches | In the page. Every term must match. An exact name comes first, then a prefix, then a match inside a name. Groups are ordered by their best result |
| What Enter does | Copies a token or class in the current format. Opens a page or section. The row and the foot of the list say which |
| What `⌘ Enter` does | Opens the token's or class's page at its row |

## Appearance

The header holds two controls. On a phone they sit at the foot of the pages sheet. A segmented control picks the theme: dark, light or system. A toggle beside it turns increased contrast on or off. The toggle flips what is in effect now. When that matches the system again, the override is removed, so no stale setting is left behind.

The site opens dark. Dark is what an app gets from the package untouched, and it is the brand's look. The choice is kept in the browser and applied before first paint.

Every page moves onto role utilities, demos included. The guide's snippets change to match in the same commit, so a page and its plain text never disagree. Raw longan, rambutan and white stay only where the palette is the subject, and are marked.

Badges, select, checkbox, radio and toggle are recipes made of raw fruit colours tuned for dark. Until project 4 makes them classes, their demos sit in a dark island with one line saying so.

## Demos

A demo takes one string of HTML. The page renders that string as the demo, and shows and copies the same string as the code. It is highlighted at build time in colours from roles. A test fails if a demo is given its markup twice.

## Tools

| Page | Tool |
|---|---|
| Typography | Your own text in every family and every step of the scale, kept for the visit |
| Motion | Each easing's curve drawn from its numbers, with Play and a scrubber. Durations play on press. Nothing plays by hover alone |

Both work by touch and without a pointer.

## For agents

Each page has plain text at its address plus `.md`. It is the guide sections that page covers, word for word. The contents column links to it and copies it. Each page names it in a `<link rel="alternate">`.

Three pages cover no guide section. Overview's plain text is the guide's opening and a list of every page with its line. Changelog's is the changelog. Logo's is its line and the code the page shows.

A test holds every section of `AGENTS.md` to exactly one page. A section added to the guide without a page fails the check.

## Descriptions and cards

Each page's one line is its `<meta name="description">` and its Open Graph text. Each page gets a 1200 by 630 card, drawn at build time without a browser: the Bruh, the page's name in Krypton, its line and, for a specimen page, a strip of its scale.

The card renderer is one module with no ties to Astro, so project 5's generator can take it over.

## The package

`@bruhs/theme` goes to 0.6.0.

| Change | Why |
|---|---|
| `bruhs-theme-lint --light` turns on a `neutral` rule | Flags raw longan, rambutan and white utilities and variables in an app that supports light. The site is its first user |
| The token file gains type roles, families and layers | The site's tables and its search read values from one place. Spacing has no tokens: its page lists patterns of Tailwind's own steps |
| The guide's snippets use roles | Seventeen lines of them hold raw neutrals today. The site's demos and the guide must match |
| Each role names the property it usually colours | The Class format needs it |
| `CHANGELOG.md` is exported | The Changelog page reads it |
| The guide spells it "color" throughout | The page names and the utilities already do. Today the guide has both |

None of this changes the generated Swift, so Pith is untouched.

## Speed

Today most pages are 3 to 7KB of HTML, 17KB of CSS and 6KB of script, compressed. Agents is 39KB because it holds the whole guide. It and Logo also load React, at 66KB.

| Budget | Limit |
|---|---|
| Script on a page that is not a tool | 30KB compressed, router included, and no framework |
| Search data | 30KB compressed, fetched on intent |
| First paint | Needs no script. Navigation, contents, heading links and demos work with script off |
| Shift after first paint | None from the shell. The contents and the bar are in the HTML |
| React | Only on Logo |

## Approaches

| Question | Chosen | Instead of | Why |
|---|---|---|---|
| Search | An index of names and a small matcher in the page | Pagefind over the built pages | People look up names here. A typed record knows a token from a heading, so Enter can copy. 450 records need no engine |
| Where a page's sections are named | In the page list | Read out of the rendered HTML | The same in dev and build, with no step after the build. The one list also feeds search, titles and cards |
| Arrow keys | Move focus once it is in a filter or a row | Taking arrows over on the whole page | Arrows keep scrolling for everyone else |
| A click on a shade | Copies and opens | Opening only, as in Reference. Copying only, as today | One action does the common thing. The open shade is the confirmation and holds the other formats |
| Where a shade's detail goes | Under its band | Console's side panel, or a popover | The contents column is too narrow for a variable name. A popover covers its neighbours |
| Demo and code | The demo is rendered from the code | Code read back from the demo. Two copies, as today | What gets copied is what the author wrote. No formatter |
| Theme control | A theme control and a contrast toggle | One control for both, as in Reference's mockup | They are two settings |
| Steering on a phone | A dock at the foot | A search field as the top bar. A header of two rows | Pages, search and the copy format sit in reach of a thumb, where the key bar sits on a desktop. Nothing sticks to the top, so the title leads |
| Guide-only topics | Pages rendered from the guide | New pages written by hand. Leaving them in the one long Agents page | Findable, with one copy of the words |
| Plain text per page | The guide's sections | Turning each page's HTML into Markdown | The guide is the canonical text |
| Icons in the shell | Phosphor paths in one component | Heroicons until project 3 | It is the chosen set. Project 3 swaps the inside of one file |

## Done when

1. **Find.** Search returns every page, every section, every token in the token file and every class in `components.css`. A test compares the counts. Every section heading has a link, and every page with two or more sections lists them.
2. **Copy.** Every format in the table copies the right string for every token that has it. A test checks each against the token file and the Swift output.
3. **Try.** The theme switch works on every page, and every page is captured in dark and in light with nothing unreadable. The two tools work by touch.
4. **No drift.** No demo holds its markup twice. No table on the site holds a value that the token file has. Every guide section belongs to one page.
5. **Reach.** A pass at 320, 390, 768, 1024, 1280, 1536 and 1920, in both themes, finds nothing broken, nothing cut off and no sideways scroll. The same pass with touch finds every target at least 44px. On throttled 3G every page is readable before its fonts arrive, and the shell's columns stay put when they do. Every page can be used with the keyboard alone. An automated accessibility check on every page in both themes finds nothing serious.
6. The budgets under [Speed](#speed) hold.
7. `bruhs-theme-lint --light` passes on the site. The package is 0.6.0 with a changelog entry. Every app's `check` is green.

## Left to the builder

File layout. How the page list is written. The matcher. The card renderer and the font files it needs. How the guide is cut into sections and which page each goes to, within the test above. The lead specimen for each foundation page other than Colors. The highlighter's colours. How the theme survives a page transition.

## Calls made

| Call | Who |
|---|---|
| Reference's layout, Specimen's bands and titles on foundation pages, Console's keys | Bryant, on 2026-11-24 |
| The design as a whole | Bryant, on 2026-11-25 |
| The dock on a phone | Claude's pick of three. Bryant asked for the phone's bar to be rethought |
| Phosphor as the icon set | Bryant, on 2026-11-24 |
| Titles stay inside the type roles | Claude |
| A hairline on the contents column, so bands run between two rules | Claude |
| A click copies and opens | Claude |
| The key map, and dropping `G` | Claude |
| Enter copies a token from search | Claude |
| Search over names only, with its own index | Claude |
| The site opens dark | Claude |
| A separate contrast toggle | Claude |
| Roles on a page of their own. Icons under Foundations. A Guidelines group | Claude |
| Six pages rendered from the guide | Claude. They are not in the programme's list for this project |
| Dark-only recipes shown in a dark island until project 4 | Claude |
| American spelling in the interface and the guide | Claude |
| The icon browser and component playgrounds wait for projects 3 and 4 | Claude. The programme's third statement names both |
| A card per page here, ahead of project 5's generator | Claude |
| Demos move onto roles, and the guide's snippets follow | Claude |
| Agents stops holding the whole guide | Claude |
| A hand-built page ends with the guide sections it does not already present | Claude |
| Text may rewrap once when a font arrives, until project 3 | Claude |
| Swift only where the Swift file has a name. No new variables or Swift names | Claude |
