# Claude Session Intelligence — Design Document

**Date**: 2026-02-17
**Status**: Approved
**Author**: Design collaboration session

---

## 1. Product Overview

A production-ready, open-source, local-first analytics dashboard for Claude Code usage. Installable via `npx claude-session-intelligence`, it scans a configurable local directory (default `~/.claude`) and provides deep observability into AI sessions.

### Hard Constraints

- Runs 100% locally — no external network calls
- Never modifies scanned directory (`~/.claude/`)
- No telemetry, analytics beacons, or automatic updates
- Privacy mode enabled by default in npm builds
- Safe for open-source distribution under MIT license

### Distribution

```bash
npx claude-session-intelligence
# or
npm install -g claude-session-intelligence
claude-session-intelligence --dir ~/.claude --port 3838
```

CLI flags: `--dir`, `--port`, `--no-open`, `--privacy-mode`, `--version`, `--help`

---

## 2. Architecture

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vue 3, TypeScript, Vite, Pinia, Vue Router, SCSS (BEM), TanStack Table, VueUse, ECharts, Vue Virtual Scroller, Floating UI |
| Backend | Node.js, TypeScript, Fastify, Zod, better-sqlite3, chokidar, worker_threads, fs/promises |
| CLI | commander |
| Testing | Vitest |
| Monorepo | pnpm workspaces |

### Project Structure

```
~/claude-session-intelligence/
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.base.json
├── apps/
│   ├── web/                    # Vue 3 + Vite SPA
│   │   ├── src/
│   │   │   ├── assets/styles/  # SCSS architecture
│   │   │   ├── components/     # Vue components
│   │   │   ├── composables/    # VueUse + custom
│   │   │   ├── layouts/        # App layouts
│   │   │   ├── pages/          # Route pages
│   │   │   ├── stores/         # Pinia stores
│   │   │   └── router/         # Vue Router
│   │   └── vite.config.ts
│   └── server/                 # Fastify REST API
│       ├── src/
│       │   ├── routes/         # API route modules
│       │   ├── services/       # Business logic
│       │   ├── workers/        # Worker thread scripts
│       │   ├── db/             # SQLite schema + queries
│       │   └── middleware/     # CSP, security, privacy
│       └── tsconfig.json
├── packages/
│   ├── shared-types/           # Zod schemas + TS types
│   ├── session-parser/         # JSONL → structured data
│   ├── cost-engine/            # Pricing tables + calculator
│   ├── insights-engine/        # Rule-based anomaly detection
│   └── cli/                    # CLI entry, arg parsing, browser launch
└── tests/
    ├── fixtures/               # Mock session data
    └── e2e/                    # Smoke tests
```

### Data Flow

```
User runs `npx claude-session-intelligence`
         │
         ▼
    ┌─────────┐
    │   CLI   │  Parses --dir, --port, --privacy-mode, --no-open
    └────┬────┘
         │
         ▼
    ┌──────────┐     watches      ┌──────────────┐
    │ Fastify  │◄────chokidar────►│  ~/.claude/   │
    │ Server   │                  │  (read-only)  │
    └────┬─────┘                  └──────────────┘
         │
         │ spawns
         ▼
    ┌───────────────┐   parse    ┌────────────┐
    │ Worker Thread │───────────►│  SQLite DB  │
    │ (indexer)     │            │ (app-local) │
    └───────────────┘            └─────┬──────┘
                                       │
    ┌──────────────────────────────────┘
    │
    ▼
    ┌─────────────┐    REST/SSE    ┌──────────┐
    │  Fastify    │───────────────►│  Vue SPA │
    │  Routes     │                │ (browser) │
    └─────────────┘                └──────────┘
```

### Key Architectural Decisions

1. **SQLite cache location**: `~/.cache/claude-session-intelligence/index.db` (XDG-compliant, never inside `~/.claude/`)
2. **Read-only guarantee**: Server opens `~/.claude/` with `O_RDONLY` flags only
3. **Incremental indexing**: Compare file mtimes against SQLite — only re-parse changed/new JSONL files
4. **Worker thread isolation**: Heavy JSONL parsing in worker threads to keep Fastify event loop responsive
5. **SSE for live updates**: Server-Sent Events (not WebSocket) for real-time monitoring
6. **Vite build embedded**: In production, Vue SPA is pre-built and served by Fastify as static files

---

## 3. Data Model

### Source Data (from ~/.claude/)

Claude Code stores data as JSONL files in `~/.claude/projects/<encoded-path>/`:

**Session index** (`sessions-index.json`): Maps session UUIDs to file paths, mtimes, message counts, git branches.

**Session JSONL** (`<uuid>.jsonl`): Line-delimited records of types:
- `user` — user messages with content, cwd, git branch, version
- `assistant` — model responses with token usage (input, output, cache_read, cache_creation), model ID, stop_reason
- `tool_use` — tool invocations with toolName, toolInput
- `tool_result` — tool outputs with result text, isError flag
- `queue-operation` — session lifecycle events
- `file-history-snapshot` — file version tracking

**Subagent JSONL** (`<uuid>/subagents/agent-<hash>.jsonl`): Same format, for parallel agent activity.

**Todo state** (`~/.claude/todos/<uuid>-agent-<uuid>.json`): JSON array of `{content, status, activeForm}`.

**Usage facets** (`~/.claude/usage-data/<uuid>-facets.json`): Session outcome, satisfaction, friction metrics.

**Stats cache** (`~/.claude/stats-cache.json`): Pre-aggregated daily activity, model token counts, hour distributions.

### SQLite Schema

```sql
sessions (
  id TEXT PRIMARY KEY,
  project_path TEXT,
  git_branch TEXT,
  first_prompt TEXT,
  message_count INTEGER,
  created_at TEXT,
  modified_at TEXT,
  duration_ms INTEGER,
  is_sidechain BOOLEAN,
  file_mtime INTEGER,
  file_path TEXT
);

messages (
  id TEXT PRIMARY KEY,
  session_id TEXT REFERENCES sessions(id),
  type TEXT,          -- user | assistant | tool_use | tool_result
  model TEXT,
  timestamp TEXT,
  input_tokens INTEGER,
  output_tokens INTEGER,
  cache_read_tokens INTEGER,
  cache_creation_tokens INTEGER,
  tool_name TEXT,
  is_error BOOLEAN,
  parent_uuid TEXT,
  content_length INTEGER
);

session_stats (
  session_id TEXT PRIMARY KEY,
  total_input_tokens INTEGER,
  total_output_tokens INTEGER,
  total_cache_read INTEGER,
  total_cache_creation INTEGER,
  total_cost_usd REAL,
  tool_call_count INTEGER,
  error_count INTEGER,
  unique_tools TEXT,   -- JSON array
  models_used TEXT,    -- JSON array
  duration_ms INTEGER
);
```

### API Design

```
GET  /api/sessions              # List with filtering, sorting, pagination
GET  /api/sessions/:id          # Full session detail
GET  /api/sessions/:id/timeline # Timeline events for Gantt/flamegraph
GET  /api/stats/overview        # KPI aggregates
GET  /api/stats/daily           # Daily time series
GET  /api/stats/models          # Per-model breakdown
GET  /api/stats/tools           # Tool usage analytics
GET  /api/stats/costs           # Cost analytics
GET  /api/insights              # Optimization recommendations
GET  /api/export/:format        # CSV/JSON/anonymized export
SSE  /api/live                  # Real-time session updates
GET  /api/health                # Health check
```

---

## 4. Package Details

### packages/shared-types

Zod schemas as single source of truth. TypeScript types inferred from Zod, never hand-written.

Core schemas: `SessionIndexSchema`, `UserMessageSchema`, `AssistantMessageSchema`, `ToolUseSchema`, `ToolResultSchema`, `QueueOperationSchema`, `FileHistorySchema`.

API response schemas: `SessionListItemSchema`, `SessionDetailSchema`, `TimelineEventSchema`, `OverviewStatsSchema`, `DailyStatsSchema`, `ToolStatsSchema`, `CostBreakdownSchema`, `InsightSchema`.

### packages/session-parser

Stream-parses JSONL files line-by-line (never loads full file). Validates each record against Zod schemas, skipping malformed lines. Builds session timeline by linking parent UUIDs into a tree. Designed to run in a worker thread.

Key functions:
- `parseSessionFile(path)` — AsyncGenerator of parsed records
- `buildSessionSummary(records)` — Aggregated session data
- `buildTimeline(records)` — Timeline events for visualization
- `resolveMessageTree(records)` — Parent-child message tree

Incremental indexing: compare file mtime against SQLite, skip unchanged files.

### packages/cost-engine

Offline cost calculation with versioned, bundled pricing tables (no network fetch).

Bundled pricing:
- claude-opus-4-6: $15 / $75 / $1.875 / $18.75 per MTok (in/out/cache-read/cache-write)
- claude-sonnet-4-5: $3 / $15 / $0.30 / $3.75 per MTok
- claude-haiku-4-5: $0.80 / $4 / $0.08 / $1 per MTok

Key functions:
- `calculateMessageCost(usage, model, date?)` — Per-message cost
- `calculateSessionCost(session)` — Aggregated session cost
- `getEffectivePricing(model, date)` — Date-aware pricing lookup

All calculations deterministic. Fully unit-tested.

### packages/insights-engine

Rule-based analysis, no external AI, no network calls.

| Rule | Detects | Severity |
|------|---------|----------|
| cost-spike | Session cost > 3x average | warning |
| context-bloat | Cache creation > 80% of input | warning |
| tool-loop | Same tool called 5+ times consecutively | warning |
| error-cascade | 3+ consecutive tool errors | critical |
| idle-session | >30min gap between messages | info |
| model-mismatch | Haiku used for complex tasks | info |
| large-output | Single response >4k output tokens | info |
| abandoned-session | <3 messages, no completion | info |
| cache-miss-rate | Cache read <10% of total input | warning |
| token-waste | Repeated similar prompts in session | warning |

Output: structured `Insight` objects with id, rule, severity, category, title, description, recommendation, and supporting data.

### packages/cli

Entry point for `npx claude-session-intelligence`. Uses `commander` for arg parsing.

Startup sequence:
1. Parse CLI args
2. Resolve and validate `--dir` path
3. Initialize SQLite cache at `~/.cache/claude-session-intelligence/index.db`
4. Start Fastify server with security middleware
5. Trigger initial index (worker thread)
6. Start chokidar file watcher
7. Open browser (unless `--no-open`)
8. Print startup banner

---

## 5. Frontend Design

### SCSS Architecture

```
src/assets/styles/
├── _variables.scss       # Color palette, spacing, typography scales
├── _tokens.scss          # Design tokens as CSS custom properties
├── _mixins.scss          # Responsive breakpoints, truncation, scrollbar
├── _animations.scss      # Shared transitions and keyframes
├── base.scss             # Reset, global typography, root variable injection
├── components/           # BEM component styles
├── layouts/              # App shell, dashboard, detail layouts
└── utilities/            # Spacing, visibility helpers
```

Three themes via CSS custom properties on `[data-theme]`: dark, light, high-contrast.

BEM naming: `.session-table`, `.session-table__header`, `.session-table__row--active`.

### Routes

```
/                     → Dashboard (overview KPIs + charts)
/live                 → Live Monitor (real-time active sessions)
/sessions             → Session table (filterable, sortable)
/sessions/:id         → Session detail (messages, timeline, cost)
/sessions/:id/timeline → Full-screen timeline view
/costs                → Cost intelligence (breakdowns, trends)
/tools                → Tool analytics (usage, errors)
/insights             → Optimization recommendations
/settings             → Privacy mode, theme, directory config
```

### Layout

```
┌──────┬────────────────────────────────────────────┐
│      │  KPI Bar (5 stat cards with sparklines)     │
│  S   ├────────────────────────────────────────────┤
│  i   │                                             │
│  d   │  Main Content Area                          │
│  e   │  (route-dependent)                          │
│  b   │                                             │
│  a   │                                             │
│  r   │                                             │
│      │                                             │
│      │                                             │
├──────┤                                             │
│Status│                                             │
└──────┴────────────────────────────────────────────┘
```

Sidebar: Dashboard, Live Monitor, Sessions, Costs, Tools, Insights, Settings. Bottom: always-visible active session indicator.

### Dashboard Page (/)

- KPI bar: Total Sessions, Total Cost, Total Tokens, Avg Cost/Session, Live indicator
- Charts: Daily Activity (stacked bar), Cost Trend (line + area), Model Distribution (donut), Activity Heatmap (hour×day grid)
- Live banner when active sessions detected: "2 active sessions | $0.14/min burn rate | View →"
- Recent Sessions: compact table with last 10 sessions

### Sessions Page (/sessions)

TanStack Table with: column visibility toggle, multi-column sorting, filter bar (text, date range, model, cost range, project), saved filter presets (localStorage), virtual scrolling for 10k+ rows, row click → session detail, batch select → export.

### Session Detail Page (/sessions/:id)

Header: project, branch, duration, messages, cost.
Tabs: Messages, Timeline, Tools, Cost, Raw.

### Live Monitor Page (/live) — KEY DIFFERENTIATOR

First-class page for real-time observability of active Claude Code sessions.

**Layout:**
```
┌──────────────────────────────────────────────────────────┐
│  🟢 LIVE — Active Session Detected                       │
│  Session: 49135b50 │ Project: dsp-copilot │ Duration: 14m│
├──────────────────────────────────────────────────────────┤
│  Live KPIs (real-time counters)                           │
│  Messages ↑  Tokens In ↑  Tokens Out ↑  Cost ↑  Tools   │
│  (+rate/min for each)                                     │
├──────────────────────────────────────────────────────────┤
│  Current Activity (agent tree)                            │
│  ● MAIN AGENT — Status, Current Tool, Model, Last msg    │
│    ├─ SUBAGENT agent-ab2dbbb (Explore) — Running          │
│    │   Tool: Read → /src/components/AppShell.vue          │
│    └─ SUBAGENT agent-a83acda (general-purpose) — Done ✓  │
├──────────────────────────────────────────────────────────┤
│  Task Progress (from ~/.claude/todos/)                    │
│  ✅ Completed tasks                                       │
│  🔄 In-progress task                                      │
│  ○  Pending tasks                                         │
├──────────────────────────────────────────────────────────┤
│  Live Timeline (auto-scrolling Gantt)                     │
│  User lane | Assistant lane | Tools lane | Subagent lanes │
├──────────────────────────────────────────────────────────┤
│  Recent Messages (live feed, auto-scrolling)              │
│  Timestamp [type] content preview                         │
└──────────────────────────────────────────────────────────┘
```

**Multi-session support**: If multiple Claude Code instances running, show session picker at top. Each session card shows: project, branch, duration, message count, cost, subagent count.

**Detection via chokidar:**
- Watch `~/.claude/projects/**/*.jsonl` — new message records
- Watch `~/.claude/projects/**/subagents/` — new subagent files
- Watch `~/.claude/todos/*-agent-*.json` — task progress
- Watch `~/.claude/projects/**/tool-results/` — tool execution

**Session state:**
- ACTIVE (green): JSONL modified < 60s ago
- IDLE (yellow): JSONL modified 1-5min ago
- ENDED (grey): JSONL modified > 5min ago

**Incremental JSONL tailing**: Track per-file byte offset, only read new bytes appended since last check. Emit new records via SSE.

**SSE event types:**
- `session:active`, `session:idle`, `session:ended`
- `message:new`, `subagent:started`, `subagent:message`, `subagent:ended`
- `todos:updated`
- `stats:tick`

**Adaptive polling:**
| State | Interval | Scope |
|-------|----------|-------|
| Active + user on /live | 500ms | Full tail + todos + subagents |
| Active + user elsewhere | 1s | JSONL tail + todos |
| Idle (1-5min) | 5s | JSONL mtime only |
| No active sessions | 30s | Directory scan for new files |
| Browser tab hidden | 60s | Mtime check only |

### Advanced Timeline (Gantt/Flamegraph Hybrid)

Built with ECharts custom series + Canvas for performance.

```
┌─ Controls: [Zoom In] [Zoom Out] [Fit] [Reset] ──────┐
├─ Minimap (full session, draggable viewport window) ──┤
│  User     |msg|    |msg|        |msg|    |msg|        │
│  Asst       |████|    |██████|     |████████████|     │
│  Tools       |Rd|Gp|   |Bash██|     |Edit| |Write|   │
│  Sub-1                               |═══Task═══|    │
│  Idle            ░░░░░░░                    ░░░░      │
├─ Legend: ● Checkpoints  ▲ Errors  ░ Idle (>2min) ────┘
```

Features: parallel swim lanes, nested tool calls within subagents, zoom/pan, idle detection, bottleneck highlighting (>10s tool calls), checkpoint markers, error markers, hover tooltips, click-to-inspect with Floating UI popovers.

### Pinia Stores

`sessions`, `overview`, `detail`, `costs`, `tools`, `insights`, `settings` (persisted to localStorage), `live` (SSE connection + active session state).

---

## 6. Privacy & Security

### Three-Layer Privacy Architecture

**Layer 1: Runtime Network Blocker**
Monkey-patch `Socket.prototype.connect` to block all non-localhost connections. Strict CSP headers: `default-src 'self'; connect-src 'self'`.

**Layer 2: Privacy Mode (default ON for npm)**
| Field | Privacy OFF | Privacy ON |
|-------|------------|------------|
| Project paths | Full path | `proj_<hash>` |
| File paths | Full path | `src/*****/file.ts` |
| Message content | Full text | `[message: 47 chars]` |
| First prompt | Full text | `[prompt: 12 words]` |
| Git branches | Full name | `branch_<hash>` |
| Usernames in paths | Visible | Replaced with `~` |

Redaction at API response layer (Fastify serializer), not storage. Toggle is instant.

**Layer 3: PII Detection**
Patterns for: API keys, emails, IP addresses, AWS keys, private keys, passwords, JWTs. Auto-redacted in privacy mode; yellow warning badge in non-privacy mode.

### Security Hardening

- Path traversal protection (resolve + realpath + home directory check)
- Safe JSON parsing (10MB line limit, 500MB file limit, skip malformed)
- Localhost-only binding (`127.0.0.1`, never `0.0.0.0`)
- Vue ErrorBoundary on every route
- No stack traces in API responses

### Export System

CSV, JSON (respects privacy setting), Anonymized Bundle (all PII stripped, paths hashed, content removed). All export processing in worker thread. Files written to user-chosen directory, never to `~/.claude/`.

---

## 7. Performance

### Targets

- First run (cold, 500 sessions): < 30s
- Subsequent runs (warm): < 1s
- SQLite query (session list): < 50ms
- Handle 10k+ sessions, 100k+ messages, 500MB+ JSONL

### Server-Side

- SQLite WAL mode for concurrent reads during writes
- Worker thread parsing (off event loop)
- Incremental mtime-based indexing
- Stream parsing (createReadStream, line-by-line)
- Prepared SQL statements
- Materialized session_stats aggregates
- Pagination (default 50, max 200)
- 500MB file size limit with warning

### Frontend

- Vue Virtual Scroller for 10k+ row tables
- TanStack Table built-in virtualization
- ECharts lazy init (IntersectionObserver)
- Pinia computed memoization
- Route-level code splitting
- Debounced filters (300ms)
- SSE event batching (16ms DOM update intervals)
- Canvas rendering for timeline
- Web Worker for large exports

---

## 8. Testing

```
tests/
├── fixtures/
│   ├── sessions/          # Mock JSONL files (simple, large, multi-tool, subagent, error)
│   ├── pricing/           # Known pricing for deterministic tests
│   └── insights/          # Sessions with known anomalies
├── unit/
│   ├── session-parser/    # JSONL parsing, timeline building, incremental index
│   ├── cost-engine/       # Cost calculation, pricing lookup, edge cases
│   ├── insights-engine/   # Each rule tested individually + integration
│   └── privacy/           # PII detection, redaction, path hashing
└── e2e/
    └── smoke.test.ts      # Start server, load dashboard, verify no errors
```

Test runner: Vitest (workspace-wide configuration).

---

## 9. Competitive Differentiation

Existing tools (ccboard, sniffly, ccusage, toktrack, claudelytics) are CLI/TUI-only or narrowly focused on cost tracking. None offers:

- Full-featured web dashboard with Vue 3 + ECharts
- Live monitoring with agent tree and task progress
- Advanced Gantt/flamegraph timeline
- Rule-based insights engine with actionable recommendations
- Privacy mode with PII detection
- All in a single `npx` command

This tool fills the gap between simple cost CLIs and enterprise Grafana stacks.
