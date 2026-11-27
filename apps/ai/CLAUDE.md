# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `pnpm dev` - Start development server
- `pnpm build` - Build the application
- `pnpm check` - Run type checking, linting, and formatting (biome)

## Architecture Overview

This is a React-based AI chat application built with React Router 7 and Vite. The application provides a chat interface for interacting with multiple LLM providers.

### Key Technologies
- **React Router 7** - Full-stack React framework with file-based routing
- **Zustand** - State management with persistence
- **AI SDK** - Handles streaming chat with OpenAI, Anthropic, and xAI
- **Tailwind CSS** - Styling on the Bruhs theme (`@bruhs/theme`)
- **Biome** - Code formatting and linting
- **TypeScript** - Type safety

### Application Structure

The app follows a component-based architecture with global state management:

**Main Components:**
- `app/routes/home.tsx` - Main page combining all UI components
- `app/components/chat.tsx` - Chat interface with message display
- `app/components/bruh.tsx` - Animated focus element
- `app/components/command-bar.tsx` - Command palette interface
- `app/components/settings.tsx` - Provider/model configuration

**State Management (`app/lib/stores.ts`):**
- `useMessageStore` - Chat messages, generation state, error handling
- `useLLMStore` - API keys, model selection (persisted)
- `useBruhStore` - Animation focus state
- `useCommandStore` - Command bar visibility
- `useInitialStore` - Initial load animation

**API Integration (`app/routes/api.llm.ts`):**
- Handles streaming text generation
- Validates API keys before use
- Supports OpenAI, Anthropic, and xAI providers
- Uses Zod for request validation

**Data Layer:**
- `app/lib/idb.ts` - IndexedDB persistence for messages
- `app/lib/data.ts` - Default models and messages
- `app/lib/types.ts` - TypeScript definitions

### Key Patterns

1. **Message Sync** - Messages are synced between Zustand store and IndexedDB via `use-message-store-sync` hook
2. **Provider Abstraction** - LLM providers are abstracted through AI SDK with unified interface
3. **Streaming** - All chat responses use streaming for real-time updates
4. **Error Handling** - Comprehensive error states in message store
5. **Animation** - Focus-based animations with `useBruhStore`

### Development Notes

- Uses custom Monaspace fonts (Neon, Argon, Krypton, Radon, Xenon)
- Biome handles all code formatting and linting
- API keys are stored in browser localStorage with validation
- Messages persist in IndexedDB for offline access
- React Scan is enabled in development for performance monitoring