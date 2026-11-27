# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a personal design system monorepo called "Bruhs" featuring a unique fruit-themed color palette and customizable emoji-like logo system. The project uses modern web technologies with a focus on performance and developer experience.

## Development Commands

**Start development server:**
```bash
pnpm dev:design
```
Starts the design system documentation site. Dev servers run through
[portless](https://github.com/vercel-labs/portless), so each app is served at a stable
named URL instead of a port: `design-bruhs.localhost`, `www-bruhs.localhost`,
`domains-bruhs.localhost`, `ai-bruhs.localhost`, `storage-bruhs.localhost`, `outside-bruhs.localhost`. The first run
starts an HTTPS proxy (may prompt for sudo to bind port 443). Set `PORTLESS=0` before any
`pnpm dev:*` command to bypass the proxy and use the plain port.


**Type checking and linting:**
```bash
pnpm check:design
pnpm check:www
pnpm check:domains
```
Type checking for individual apps. The design and www apps use Astro's TypeScript checker, while domains uses Biome for linting and type checking.

**Build all packages:**
```bash
pnpm build
```
Builds both the UI package and design system app using Turborepo.

**Start landing page:**
```bash
pnpm dev:www
```
Starts the simple landing page on default port.

**Start domains app:**
```bash
pnpm dev:domains
```
Starts the domain search application using TanStack Start.

**Package management:**
Always use `pnpm` for installing dependencies. This is a pnpm workspace with strict dependency management.

## Architecture

### Monorepo Structure
- **`apps/design/`** - Astro 5 static site for design system documentation
- **`apps/www/`** - Simple landing page/portfolio site (Astro 5)
- **`apps/domains/`** - Domain search application (TanStack Start + React 19)
- **`apps/outside/`** - Outside, the Expo pixel step MMO. Follow `apps/outside/AGENTS.md`, including its standing goal: keep polishing the game every session
- **`apps/outside-site/`** - Outside's landing page and waitlist for `outside.bruhs.app` (static Astro 5). Renders the game's own sprites, scenes and data from `apps/outside` at build time
- **`apps/api/`** - `bruhs-api`, the shared Convex backend
- **`packages/ui/`** - Shared components, styles, and design tokens

### Technology Stack
- **Astro 5** - Static site generator with React islands for interactivity
- **TanStack Start** - Full-stack React framework with SSR (domains app)
- **React 19** - For interactive components and full-stack domains app
- **TailwindCSS 4** - Utility-first CSS with custom design tokens
- **TypeScript 5.8.3** - Strict mode enabled
- **Turborepo** - Build orchestration
- **pnpm workspaces** - Package management
- **Shiki** - Code syntax highlighting
- **Biome v2** - Fast linting and code checking (configured for domains app only)
- **TanStack Query** - Data fetching and caching (domains app)
- **Vite** - Fast build tool for TanStack Start application

### Design System Architecture

**Color Palette:**
The design system uses a unique fruit-themed color naming convention:
- **Lychee** (red), **Persimmon** (orange), **Durian** (yellow)
- **Pandan** (green), **Blueberry** (blue), **Mangosteen** (purple), **Dragonfruit** (pink)
- **Rambutan** (warm gray/foreground), **Longan** (brown/background)

These names must match the tokens in `packages/ui/src/styles/base.css` (`--color-<name>-<step>`); a name that isn't defined there renders as no color at all.
- **Bruh colors** (special branding colors)

All colors use OKLCH color space with 11-step scales (50-950) defined in CSS custom properties at `packages/ui/src/styles/base.css`.

**Typography:**
- **Monaspace** variable font family (Argon, Krypton, Neon, Radon, Xenon)
- Responsive type scale: Display → Headings → Body → Labels → Code → Interactive
- Self-hosted fonts for performance and privacy
- Research-based line heights and letter spacing

**Component Strategy:**
- Static content uses Astro components (`.astro` files)
- Interactive elements use React components with client directives
- Shared components go in `packages/ui/`
- App-specific components stay in `apps/design/src/components/`

### Logo System
The "Bruhs" logo is a customizable SVG system with:
- Three variants: `left`, `original`, `right` (different eye positions)
- Dynamic color variations using the fruit color palette
- React component (`BruhsSVG`) with fallback positioning
- Eye and mouth positioning calculated programmatically

## Development Guidelines

**When working with colors:**
- Use the established fruit-themed naming convention
- Define new colors in OKLCH color space
- Add to `packages/ui/src/styles/base.css` with 11-step scales
- Use semantic names when possible

**When adding components:**
- Shared/reusable components → `packages/ui/`
- Design system specific → `apps/design/src/components/`
- Use TypeScript interfaces for props
- Follow existing naming patterns

**Performance considerations:**
- Favor static generation over client-side rendering
- Use React components only when interactivity is needed
- Add `client:visible` or similar directives appropriately
- Keep bundle size minimal

**Styling approach:**
- Use TailwindCSS utilities first
- Custom CSS should use design tokens (CSS custom properties)
- Responsive design is mobile-first
- Dark theme is the default (longan backgrounds, rambutan text)

## Code Examples and Documentation

The design system includes a code viewer that generates copy-paste ready React components. When updating the `BruhsSVG` component or similar, ensure the code examples in `LogoShowcase.tsx` remain dependency-free and self-contained for easy adoption.

## Key File Locations

**Design Tokens:**
- `packages/ui/src/styles/base.css` - All color definitions and CSS custom properties
- `packages/ui/src/index.ts` - Package exports and utilities
- `packages/ui/fonts/` - Self-hosted Monaspace font files

**Configuration:**
- `turbo.json` - Build pipeline configuration with dependency management
- `pnpm-workspace.yaml` - Workspace definition for apps and packages
- `astro.config.mjs` - Astro configuration with React integration and Vercel adapter
- `apps/domains/biome.jsonc` - Biome linting configuration for domains app only

**Data:**
- `apps/design/src/data/` - Structured data exports for colors, typography, and branding

## Deployment

The design system is deployed to Vercel automatically. The build process is optimized for static generation with minimal JavaScript output.