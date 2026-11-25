# Changelog

## 0.5.0 (2026-11-24)

Roles, light mode and increased contrast. Dark apps keep their look apart from the changes listed under Changed.

### Added

- **Roles in CSS.** Every role in `src/lib/semantic.ts` is a `--role-*` variable with a utility, as in `bg-canvas`, `text-fg-secondary` and `border-hairline`. New roles cover raised surfaces, the scrim, neutral fills and the danger fill.
- **Light and follow-the-system.** Set `data-theme="light"` or `data-theme="system"` on `<html>`, or on any element for an island. Dark stays the default.
- **Increased contrast.** The theme's classes follow the system's setting, and `data-contrast="more"` turns it on by hand.
- **`bruhs-theme-tokens`.** One command writes the roles as CSS, the Swift tokens, a JSON token file and a hex palette for React Native, each with `--check`.
- **`@bruhs/theme/tokens.json`.** Every colour, role and scale in one file. Its shape may change until 1.0.
- **Ring strengths.** `--ring-5`, `--ring-10`, `--ring-15` and `--ring-20`.
- **A contrast check on every surface.** `verify-tokens` holds 96 pairs to their floor in each of four appearances.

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

### Removed

- `minContrast` on a role and `backgroundRoles`, from `@bruhs/theme/semantic`. `contrastChecks` replaces them.
