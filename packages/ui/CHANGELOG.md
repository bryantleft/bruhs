# Changelog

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
