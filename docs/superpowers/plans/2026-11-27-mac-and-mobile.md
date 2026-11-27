# Mac and mobile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The theme's native half becomes a Swift package that Pith uses, the native lint's theme rules are shared, and React Native gets a documented token module.

**Architecture:** `packages/swift` (product `BruhsTheme`) holds the generated tokens and the pieces moved from Pith, all `public`. Pith depends on it by path and re-exports it from one file. `bruhs-theme-lint-native` and `bruhs-theme-tokens react-native` are new commands of `@bruhs/theme`.

**Tech Stack:** SwiftPM 6.0, SwiftUI and AppKit on macOS 14, Node 26 `node --test`, TypeScript by type stripping.

**Spec:** `docs/superpowers/specs/2026-11-27-mac-and-mobile-design.md`

## Global Constraints

- Nothing about how Pith looks or behaves changes. Pith's `swift build` and `swift test --package-path native` pass after every task.
- Names stay: `BruhsColor`, `BruhsNSColor`, `BruhsPalette`, `BruhsRadius`, `BruhsMotion`, `BruhsSymbol`, `BruhsType`, `BruhsFonts`, `BruhsBadge`, `BruhsButtonStyle`, `.bruhsSoft`, `.bruhsGhost`, `.bruhsSoftDanger`, `bruhsWell`, `BruhsSidePanel`, `BruhsScroller`, `bruhsScrollers`, `BruhsSkeleton`.
- Pith-only stays in Pith: `TextSize`, the chips, `LabeledFigure`, `ProtectedMark`, `Icons`, `AppIconCache`, `SystemIconView`, `AppIconView`, `MiniTrend`, `CapacityBar`, `IconAppearance`.
- The user's uncommitted files under `apps/storage` (native/README.md, scanner/, tests/mcp-client.integration.ts) are never staged or edited.
- Commits go straight to main, pushed as each is verified. Conventional Commits, `Assisted-by: Claude:claude-opus-5-5`.

## Review Focus

1. A Pith file that uses a moved piece without importing anything: the re-export must cover every file, including the smoke test and UI audit.
2. `BruhsType` read inside a SwiftUI body must still track the text size, so the View menu's Bigger Text still redraws.
3. A `public` declaration whose default argument or stored property type is internal: the package won't compile, or Pith can't call it.
4. The React Native module's alpha roles: a role that is a token at an alpha has no hex of its own, and must be written so React Native draws it.
5. The shared lint run on a folder with no Swift files, and on `BruhsTokens.swift`, which it must skip.

---

### Task 1: Public Swift tokens, written into the package

**Files:** `packages/ui/scripts/lib/emit-swift.ts`, its test, `packages/swift/Package.swift`, `packages/swift/Sources/BruhsTheme/BruhsTokens.swift`, `packages/ui/package.json` (check).

- [ ] Test: every top-level declaration the emitter writes is `public` (enums, statics, the func `appearanceColor` may stay private). Fail, implement, pass.
- [ ] Write the package's tokens with `bruhs-theme-swift`. `swift build --package-path packages/swift`.
- [ ] The theme's `check` adds `node scripts/swift-tokens.mjs ../swift/Sources/BruhsTheme/BruhsTokens.swift --check`. Commit.

### Task 2: The pieces move

**Files:** Create `packages/swift/Sources/BruhsTheme/{Fonts,Type,Badge,ButtonStyle,Well,SidePanel,Scroller,Skeleton}.swift`, `packages/swift/Tests/BruhsThemeTests/BruhsThemeTests.swift`. Modify Pith's `Theme.swift`, `Skeleton.swift` (deleted), `BruhsTokens.swift` (deleted), `App.swift`, `Package.swift`; create `Theme/BruhsTheme.swift` with `@_exported import BruhsTheme` and the text-size hookup.

**Produces:** `BruhsFonts.register(folder: URL?)`, `BruhsType.scale: @MainActor (CGFloat) -> CGFloat`.

- [ ] Package tests: `BruhsType.scale` reaches `data`, `title` and the faces; with no fonts registered, `dataFace` is the system monospaced face; `BruhsNSColor.canvas` resolves differently under `.aqua` and `.darkAqua`. Fail, implement, pass with `swift test --package-path packages/swift`.
- [ ] Pith builds and its tests pass. `check:mac` gains `swift test --package-path ../../packages/swift` and points `swift-tokens --check` at the package. Commit.

### Task 3: The shared native lint

**Files:** Create `packages/ui/scripts/lint-native.mjs`, `packages/ui/scripts/lib/lint-native.mjs`, `packages/ui/tests/lint-native.test.ts`. Modify `apps/storage/scripts/lint-native.mjs`, `packages/ui/package.json` (bin).

**Produces:** `THEME_RULES`, `SEPARATORS`, `lintFiles(files, rules) -> string[]`, `swiftFiles(dir)`.

- [ ] Tests: each theme rule fails its case and names the fix; a `bruhs-native-ignore` line passes; comments may use dashes; `BruhsTokens.swift` is skipped; a folder with no Swift passes; the command exits 1 with findings and 0 clean. Fail, implement, pass.
- [ ] Pith's script runs the shared rules plus its own, with the same output as before on Pith's tree. Lint the package's own sources in `check:mac`. Commit.

### Task 4: React Native tokens

**Files:** Create `packages/ui/scripts/lib/emit-react-native.ts`, `packages/ui/tests/emit-react-native.test.ts`. Modify `packages/ui/scripts/tokens.mjs`.

- [ ] Tests: `palette` matches `palette-ts`'s values; `roles.dark.canvas` is longan-950's hex; a mixed role is a hex; an alpha role is `rgba(…)` with its alpha; a high-contrast appearance without its own value takes the plain one; `radius.grape` is 8; `motion.duration.standard` is 250; `motion.ease.standard` is four numbers; `fonts.neon` is the family name. The command writes and `--check`s a file. Fail, implement, pass. Commit.

### Task 5: The guide, the site and the release

**Files:** `packages/ui/AGENTS.md` (section 18 as Native apps, with The Swift package, The lint, React Native), `packages/ui/README.md`, `packages/ui/CHANGELOG.md`, `packages/ui/package.json` (0.10.0), `apps/design/src/site/pages.ts` (`/mac` named Native apps, its guide address), tests that pin them, the programme doc.

- [ ] Guide tests: the section names the package path, the re-export line, both commands and the module's five exports. Site test: `/mac` renders the three new parts. Run every check. Commit.
