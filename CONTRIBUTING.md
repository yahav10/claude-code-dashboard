# Contributing to Claude Code Dashboard

Thank you for your interest in contributing! Please read our [Code of Conduct](CODE_OF_CONDUCT.md) before participating.

## Development Setup

1. **Prerequisites**: Node.js >= 20, pnpm >= 9
2. **Clone and install**:
   ```bash
   git clone https://github.com/yahav10/claude-code-dashboard.git
   cd claude-code-dashboard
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

## Security Guidelines

This project has strict security requirements. All contributions must maintain these guarantees:

- **Never add outbound network calls** — The network guard blocks all non-localhost connections. Do not introduce any code that requires external network access.
- **Never add telemetry or tracking** — No analytics, no phone-home, no external service integration.
- **Always test PII detection** — If you add new data pipelines or content display, ensure `redactPII()` is applied before data reaches the browser or persistent storage.
- **Never log environment variables** — API keys and secrets must never appear in console output, log files, or error messages.
- **Never write to user data** — CSI is read-only. Never modify files in `~/.claude/`.

## Testing

Tests use Vitest. Each package has its own test suite:

```bash
pnpm test                              # Run all tests
pnpm test -- apps/server               # Run server tests
pnpm test -- packages/cost-engine      # Run specific package tests
```

## Pull Request Guidelines

- Keep PRs focused on a single concern
- Include tests for new functionality
- Update documentation if adding user-facing features
- Ensure privacy and security guarantees are maintained
