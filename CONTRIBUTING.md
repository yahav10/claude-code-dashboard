# Contributing to Claude Session Intelligence

Thank you for your interest in contributing!

## Development Setup

1. **Prerequisites**: Node.js >= 20, pnpm >= 9
2. **Clone and install**:
   ```bash
   git clone https://github.com/<owner>/claude-session-intelligence.git
   cd claude-session-intelligence
   pnpm install
   ```
3. **Start development**:
   ```bash
   pnpm dev  # Starts Fastify server on :3838 + Vite dev server on :5173
   ```

## Project Structure

This is a pnpm monorepo. Packages are built with TypeScript (`tsc`), the web app with Vite.

- `packages/` — Shared libraries (cost-engine, session-parser, insights-engine, shared-types, cli)
- `apps/server/` — Fastify API server with SQLite
- `apps/web/` — Vue 3 SPA

## Development Workflow

1. Create a feature branch from `main`
2. Write tests first (TDD)
3. Implement the feature
4. Run `pnpm test` — all tests must pass
5. Run `pnpm typecheck` — no type errors
6. Submit a pull request

## Code Style

- TypeScript strict mode everywhere
- Vue 3 Composition API with `<script setup>`
- SCSS with BEM naming convention
- CSS custom properties for theming (see `_tokens.scss`)
- Zod schemas as single source of truth for types

## Testing

Tests use Vitest. Each package has its own test suite:

```bash
pnpm test                    # Run all tests
pnpm test -- packages/cost-engine  # Run specific package tests
```

## Pull Request Guidelines

- Keep PRs focused on a single concern
- Include tests for new functionality
- Update documentation if adding user-facing features
- Ensure privacy guarantees are maintained — no outbound network calls
