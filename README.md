# Claude Session Intelligence

> Local-first analytics dashboard for Claude Code usage. Understand your AI coding patterns, costs, and performance — all without leaving your machine.

## Quick Start

```bash
npx claude-session-intelligence
```

Opens a dashboard at `http://localhost:3838` analyzing your Claude Code sessions from `~/.claude/`.

## Features

- **Dashboard** — KPIs, daily activity charts, cost trends, model distribution, activity heatmap
- **Sessions Browser** — Virtual-scrolled table with multi-column sorting, filters, and column toggles
- **Session Detail** — Message-by-message view, tool breakdown, cost waterfall
- **Advanced Timeline** — Gantt-style visualization with swim lanes, zoom, minimap, and click-to-inspect
- **Live Monitor** — Real-time session tracking via SSE with agent tree, task progress, and message feed
- **Cost Analytics** — Per-model and per-day breakdowns with 30-day forecast
- **Tool Usage** — Invocation counts, error rates, and frequency tables
- **AI Insights** — 10 automated detection rules (cost spikes, tool loops, context bloat, error cascades, etc.)
- **Themes** — Dark, light, and high-contrast modes
- **Privacy First** — Everything runs locally. Network guard blocks outbound connections. PII detection and redaction built-in.

## CLI Options

| Option | Default | Description |
|--------|---------|-------------|
| `--dir <path>` | `~/.claude` | Directory to scan for sessions |
| `--port <number>` | `3838` | Server port |
| `--no-open` | `false` | Don't auto-open browser |
| `--privacy-mode` | `true` | Enable PII redaction |

## Privacy & Security

Claude Session Intelligence is designed with privacy as a core principle:

1. **Network Isolation** — Monkey-patches `net.Socket.prototype.connect` to block all non-localhost connections
2. **PII Detection** — Regex-based scanner for API keys, emails, IPs, AWS credentials, JWTs, and more
3. **Privacy Mode** — When enabled (default), paths are SHA-256 hashed, message content is length-masked, and detected PII is replaced with `[REDACTED:type]`
4. **Read-Only** — Never writes to or modifies your `~/.claude/` directory
5. **No Telemetry** — Zero analytics, tracking, or phone-home behavior

## Architecture

```
packages/
  shared-types/     # Zod schemas, TypeScript types
  cost-engine/      # Token pricing tables, cost calculator
  session-parser/   # JSONL reader, session & timeline builders
  insights-engine/  # 10 detection rules for session analysis
  cli/              # CLI entry point (npx target)
apps/
  server/           # Fastify API, SQLite, worker indexer, SSE
  web/              # Vue 3 SPA, ECharts, TanStack Table
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vue 3, TypeScript, Vite, Pinia, SCSS (BEM) |
| Charts | ECharts (tree-shaken) |
| Tables | TanStack Vue Table + Vue Virtual |
| Backend | Fastify 5, better-sqlite3 (WAL mode) |
| Validation | Zod schemas as single source of truth |
| CLI | Commander.js |
| Testing | Vitest (TDD) |

## Development

```bash
# Prerequisites
node >= 20, pnpm >= 9

# Install dependencies
pnpm install

# Start dev server (API on :3838, web on :5173)
pnpm dev

# Run tests
pnpm test

# Type check
pnpm typecheck

# Production build
bash scripts/build.sh
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE).
