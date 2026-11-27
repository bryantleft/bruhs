# Mac and mobile

**Status:** Built on Bryant's "Address and complete project 6" (2026-11-27). There was no round of questions: every choice below is Claude's, marked so, and open to a no. **Programme:** project 6 of [the complete system](2026-11-24-bruhs-complete-system-design.md), the last.

## Why

The programme's gap: the native pieces are trapped in Pith. `BruhsType`, `BruhsButtonStyle`, `BruhsBadge`, `BruhsSidePanel`, `BruhsScroller` and the skeleton live in `apps/storage/native/Sources/Pith/Theme/`, with the generated tokens beside them. A second Mac app would copy them, and the guide points at Pith's files as the way to do it. Pith's native lint holds rules that are the theme's, not Pith's. React Native apps have `bruhs-theme-tokens palette-ts`, which writes the palette alone, and the guide says nothing about React Native at all.

## Goals

1. A Swift package of the theme's native half, with Pith as its first user. Nothing specific to Pith moves.
2. The native lint's theme rules shared, with Pith's own rules staying Pith's.
3. A documented token module for React Native: the palette, the roles in each appearance, the radii and the motion.

## Not doing

- Changing how Pith looks or behaves. The move is a move: Pith builds from the same code, now in two packages.
- Outside. It keeps its pixel look and its palette module, which stays as it is.
- Publishing the Swift package anywhere. SwiftPM reads a package from a repository's root, so an app outside this repo can't depend on it by URL. It is a path dependency here; publishing it is a later decision.
- Native components for React Native. The module is tokens.

## Approaches

| | A. `packages/swift`, a path dependency | B. Inside `packages/ui` | C. A target in Pith's own package |
|---|---|---|---|
| How | Its own `Package.swift`, product `BruhsTheme`; Pith adds `.package(path: "../../../packages/swift")` | `packages/ui/swift/`, shipped in the npm tarball | A second library target beside `Pith` |
| Second app | Adds the same path dependency | Could copy it out of `node_modules`, but SwiftPM can't depend on a package inside an npm folder cleanly | Has to depend on Pith's whole package, Sparkle included |
| Cost | One more top-level package | Swift sources in an npm package nobody installs them from | Doesn't separate anything |

**Chosen: A** (Claude's call).

## Design

### The Swift package

`packages/swift`, SwiftPM tools 6.0, macOS 14, one library product, `BruhsTheme`. Its sources:

| File | What | From Pith |
|---|---|---|
| `BruhsTokens.swift` | The generated palette, roles, radii, motion and symbols, now `public` | Moved; `bruhs-theme-swift` writes here |
| `Fonts.swift` | `BruhsFonts`, which registers Monaspace from a folder the app names, and `Font.monaspace` | Pith's `register()` read Pith's own bundle path; the folder is now the app's argument |
| `Type.swift` | `BruhsType`, the type roles, with `BruhsType.scale`, a function an app sets to scale every role | Pith's roles read Pith's `TextSize`; Pith now sets `scale` to it |
| `Badge.swift`, `ButtonStyle.swift`, `Well.swift`, `SidePanel.swift`, `Scroller.swift`, `Skeleton.swift` | The pieces as they are | Moved, made `public` |

What stays in Pith: the status chips, `LabeledFigure` (it needs Pith's crossfading text), the icon views and caches, `MiniTrend`, `CapacityBar`, `TextSize` and everything Pith-only. Pith's target re-exports the package from one file (`@_exported import BruhsTheme`), so no other Pith file changes.

Its tests run in the Mac job of CI, beside Pith's: the type roles fall back to the system's monospaced face without Monaspace, `scale` reaches every role, and the roles resolve to different colors in light and dark.

### The tokens

`bruhs-theme-swift` writes `public` declarations, so the file works inside a package as well as an app. The theme's `check` holds the package's copy to the tokens, as Pith's `check:mac` held Pith's.

### The native lint

`bruhs-theme-lint-native <folder>…` is a new command of the theme. It holds the rules that are the theme's: no system accent or system colors, no large in-content titles, type from `BruhsType`, no indeterminate spinner, and no bullets, middle dots or dashes in interface text. Pith's `lint-native.mjs` keeps what is Pith's (the System Settings opener, DiskModel's writes, the disk map's web files) and runs the shared rules through the same module.

### React Native

`bruhs-theme-tokens react-native <file>` writes one self-contained TypeScript module:

- `palette`: every color as hex;
- `roles`: `dark`, `light`, `darkContrast` and `lightContrast`, each role as a color string;
- `radius`: each fruit radius in points;
- `motion`: each duration in milliseconds and each easing as its four Bézier numbers;
- `fonts`: a name for each Monaspace family, under which the app loads its own OTF or TTF files.

It is generated into the app, not imported from the package. Metro would have to transform the package's TypeScript and its JSON import attributes, and a generated file can't change under an app without its `--check` failing. `palette-ts` stays for an app that wants the palette alone, as Outside does.

### The guide and the site

Section 18 becomes "Native apps". It covers the Swift package and how to link it, the shared lint, and a new React Native part. The site's `/mac` page keeps its address and takes the new name.

## Done when

The package is 0.10.0. Pith builds and its tests pass on the shared package, with its `check:mac` running the package's tests and the shared lint. The React Native module has a test and a section. The theme's `check` holds the Swift package's tokens.

## Left to the builder

File names inside the package, test names, and the lint's exact output.

## After review

A fresh reviewer read the range from `5844aaa` on 2026-11-27 and said "yes, with fixes". It checked the moved Swift against the originals line by line, and ran Pith's 451 tests and the package's 5.

**Fixed.**
- The React Native part said to load the package's font files, which are web fonts a native app can't load. It now says to load Monaspace's own OTF or TTF files under the names in `fonts`, in static weights. Test: section 18's React Native part names OTF or TTF.
- The 0.10.0 entry didn't say that every brand file 0.9.0 wrote fails `bruhs-theme-brand --check` until an app writes them once more, nor what the brand fixes were. Test: the 0.10.0 entry's Changed and Fixed parts.

**Rulings on what the reviewer declined to judge.** Each stands, with what it costs if wrong.
- Pith on screen (Bigger Text redrawing, fonts in the packaged app) is judged by code and by CI's UI audit and smoke test, not by launching it here. Cost: a text-size change that needs a relaunch to show.
- Pith's universal build and the full `check:mac` with `cargo` were not run here, since the scanner holds the user's uncommitted work. CI's Mac job runs both.
- `bruhs-theme-brand` still ignores an unknown flag such as `--chekc`, as it did before this range.
- 0.9.0 was never published, so no app outside this repo has brand files to rewrite yet.
- The path dependency, the generated module and not publishing the Swift package are Claude's calls, listed above.

**Deferred minors.**
- `bruhs-theme-lint-native` prints a Node stack for a folder that doesn't exist or a file in its place.
- The React Native emitter leaves out an easing that isn't a `cubic-bezier()`, and would write `NaN` for a radius in another unit, where it should stop.
- The type rule spares any file named `Type.swift` or `Theme.swift`, and the guide doesn't say so.
- The command's header names `scripts/lib/lint-native.mjs` where the guide names `@bruhs/theme/lint-native`, and Pith imports by path.
- `SkeletonView` is public without the `Bruhs` prefix, for Pith's smoke test.
- The package's type tests depend on running in source order.
- The guide doesn't name React Native's calls for Increase Contrast.
- The package's identity is `swift`, after its folder.
- The guide's anchor `native-mac-apps` is now `native-apps`.
