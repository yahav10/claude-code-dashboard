# Claude Code Dashboard (CSI) — Application Overview

## High-Level Summary

**CSI** is a local-first analytics and control dashboard for Claude Code usage. It runs entirely on your machine — a Fastify server scans `~/.claude/projects/` for JSONL session logs, indexes them into a local SQLite database, and serves a Vue 3 SPA at `http://localhost:3838`.

The application serves **three distinct user needs**:

1. **Analytics** (passive) — Understand past Claude Code usage: costs, token consumption, tool usage patterns, model distribution, and diagnostic insights across all sessions.
2. **Live Monitoring** (real-time) — Watch active Claude Code sessions as they happen via Server-Sent Events, with a real-time message feed, task progress, and KPIs.
3. **Interactive Agent Control** (active) — Start, resume, and control Claude Code sessions directly from the browser via WebSocket, including approving/denying tool permissions.

---

## Architecture

```
┌────────────────────────────────────────────────────────┐
│                    Browser (Vue 3 SPA)                 │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│  │  Pinia   │ │  Router  │ │ ECharts  │ │ TanStack │  │
│  │  Stores  │ │  (9 pgs) │ │  Charts  │ │  Table   │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
│         │ REST            │ SSE           │ WebSocket  │
└─────────┼─────────────────┼───────────────┼────────────┘
          ▼                 ▼               ▼
┌────────────────────────────────────────────────────────┐
│              Fastify Server (:3838)                     │
│  ┌─────────┐  ┌──────────┐  ┌───────────────────────┐  │
│  │ REST API│  │ SSE /live│  │ WS /api/agent/ws      │  │
│  │ 12 endpt│  │ file poll│  │ Claude Agent SDK      │  │
│  └────┬────┘  └────┬─────┘  └───────────────────────┘  │
│       ▼            ▼                                    │
│  ┌─────────┐  ┌──────────────┐                          │
│  │ SQLite  │  │ ~/.claude/   │                          │
│  │  (DB)   │  │ projects/    │                          │
│  └─────────┘  │ (JSONL files)│                          │
│               └──────────────┘                          │
└────────────────────────────────────────────────────────┘
```

### Monorepo Package Structure

| Package | Name | Role |
|---|---|---|
| `apps/server` | `@csi/server` | Fastify REST/WS/SSE server, SQLite indexer |
| `apps/web` | `@csi/web` | Vue 3 SPA dashboard |
| `packages/shared-types` | `@csi/shared-types` | Zod schemas + TypeScript types shared by all packages |
| `packages/session-parser` | `@csi/session-parser` | JSONL reader, session summary builder, timeline builder |
| `packages/cost-engine` | `@csi/cost-engine` | Per-model token cost calculator |
| `packages/insights-engine` | `@csi/insights-engine` | Rule-based insight generation |
| `packages/cli` | `@csi/cli` | CLI entry point |

### Tech Stack
- **Frontend**: Vue 3 + TypeScript, Pinia (state), Vue Router, Apache ECharts, TanStack Table/Virtual, Marked (markdown), SCSS with CSS custom properties for theming
- **Backend**: Fastify, better-sqlite3, @fastify/websocket, @anthropic-ai/claude-agent-sdk
- **Design**: 3 themes (dark default, light, high-contrast), Inter font, JetBrains Mono for code

---

## Global Layout: `AppShell.vue`

Every page lives inside this shell:

```
┌─────────────────────────────────────────────────────┐
│ ┌────────┐ ┌──────────────────────────────────────┐ │
│ │        │ │          TheKpiBar (top)              │ │
│ │  The   │ │  [Sessions] [Cost] [Tokens] [Avg] [Live] │
│ │ Side   │ ├──────────────────────────────────────┤ │
│ │  bar   │ │                                      │ │
│ │        │ │         <router-view />               │ │
│ │ (nav)  │ │      (scrollable content area)       │ │
│ │        │ │                                      │ │
│ │        │ │                                      │ │
│ └────────┘ └──────────────────────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

### `TheSidebar`
- **Width**: 240px expanded / 56px collapsed (toggle button, persisted to localStorage)
- **Brand**: "CSI" in purple bold text
- **Nav items** (8): Dashboard, Sessions, Live, Agent, Costs, Tools, Insights, Settings
- **Each item**: inline SVG icon (18x18) + label text. Active route gets blue highlight with tinted background.
- **Collapsed mode**: icons only, centered.

### `TheKpiBar`
- **4 KPI cards** in a horizontal row: Sessions (blue), Total Cost (purple), Total Tokens (cyan), Avg Cost/Session (orange)
- **Live indicator** (5th card): pulsing green dot + "N Live" when sessions are active, grey "No active" otherwise
- Each KPI card has a 3px colored top accent bar
- Horizontally scrollable if viewport too narrow

---

## Pages & Components

### 1. Dashboard (`/`)

**Purpose**: At-a-glance overview of all Claude Code usage.

**Layout**: 2-column grid of charts + full-width table at bottom.

```
┌──────────────────────────────────────────────────────┐
│  [LiveBanner - only if active sessions exist]        │
├─────────────────────────┬────────────────────────────┤
│  DailyActivityChart     │  CostTrendChart            │
│  (stacked bar:          │  (line with area:          │
│   sessions + messages   │   daily cost + 7-day       │
│   per day)              │   moving average)          │
├─────────────────────────┼────────────────────────────┤
│  ModelDistributionChart │  ActivityHeatmap           │
│  (donut pie:            │  (heatmap grid:            │
│   tokens by model)      │   day-of-week × hour)      │
├─────────────────────────┴────────────────────────────┤
│  ModelUsageOverTime (stacked area: msgs by model)    │
├──────────────────────────────────────────────────────┤
│  RecentSessionsTable (last 10 sessions)              │
│  Columns: Date | Project | Messages | Cost | Duration│
│  Click row → /sessions/:id                           │
└──────────────────────────────────────────────────────┘
```

**Data**: `overviewStore` (sessions, cost, tokens, daily activity) + `sessionsStore` (last 10) + direct API call for model stats.

**Loading state**: 4 skeleton shimmer placeholders. **Error state**: error card with retry button.

**Components**:
| Component | Type | Key Behavior |
|---|---|---|
| `LiveBanner` | Conditional banner | Green pulsing dot, session count, burn rate, "View →" link to /live. Slide-in animation. |
| `DailyActivityChart` | ECharts stacked bar | X=dates (rotated 45°), 2 series stacked |
| `CostTrendChart` | ECharts line+area | Smooth curve + dashed 7-day moving average |
| `ModelDistributionChart` | ECharts donut | 40-70% radii, emphasis label in center |
| `ActivityHeatmap` | ECharts heatmap | Blue color scale, 7 rows × 24 cols |
| `ModelUsageOverTime` | ECharts stacked area | Only shown if data exists |
| `RecentSessionsTable` | HTML table | 5 columns, clickable rows |

---

### 2. Sessions (`/sessions`)

**Purpose**: Searchable, filterable, sortable master list of all indexed sessions.

```
┌──────────────────────────────────────────────────────┐
│  SessionFilters                                      │
│  [Search...] [Date From] [Date To] [Model ▾]        │
│  [Project ▾] [Cost Min] [Cost Max]                   │
├──────────────────────────────────────────────────────┤
│  [ColumnToggle ▾]                                    │
├──────────────────────────────────────────────────────┤
│  SessionTable (virtualized, sortable)                │
│  Date | Project | Branch | Prompt | Msgs | Tokens In│
│  Tokens Out | Cost | Duration | Tools | Errors |Model│
│  ─────────────────────────────────────────────────── │
│  row 1 (clickable → /sessions/:id)                   │
│  row 2                                               │
│  ...                                                 │
├──────────────────────────────────────────────────────┤
│  Pagination: [← Prev] Page 1 of 12 [Next →]         │
└──────────────────────────────────────────────────────┘
```

**Data**: `sessionsStore` with filters → `GET /api/sessions?<params>`.

**Components**:
| Component | Props/Behavior |
|---|---|
| `SessionFilters` | Emits `update:filters`. Search is LIKE on prompt or project path. Date range, model, project, cost range. |
| `ColumnToggle` | Dropdown checklist. Column visibility persisted to localStorage (`csi-column-visibility`). |
| `SessionTable` | TanStack Table + TanStack Virtual. Max height `calc(100vh - 280px)`. Click column header to sort. Click row to navigate. |

---

### 3. Session Detail (`/sessions/:id`)

**Purpose**: Deep dive into a single session.

```
┌──────────────────────────────────────────────────────┐
│  SessionHeader                                       │
│  [← Back]  project-name  #branch  v2.1.47  default  │
│  Created: Jan 15  Duration: 12m  Messages: 34        │
│  Cost: $0.2345  Files: 8  Compactions: 2  Thinking: 5│
├──────────────────────────────────────────────────────┤
│  [Messages] [Timeline] [Tools] [Cost]   ← tab bar   │
├──────────────────────────────────────────────────────┤
│                                                      │
│  Tab content area (scrollable):                      │
│                                                      │
│  MESSAGES TAB:                                       │
│    MessageList - color-coded by type                 │
│    (user=blue, assistant=purple, tool=grey, error=red)│
│    Click to expand/collapse truncated content        │
│                                                      │
│  TIMELINE TAB:                                       │
│    SessionTimeline - Gantt-style ECharts             │
│    3 lanes: User | Assistant | Tools                 │
│    Zoom In/Out/Reset buttons + drag slider           │
│    Click event → TimelineTooltip popup               │
│    "Open Full-Screen Timeline →" link                │
│                                                      │
│  TOOLS TAB:                                          │
│    SessionToolBreakdown - horizontal stacked bar     │
│    (success + error per tool)                        │
│                                                      │
│  COST TAB:                                           │
│    SessionCostWaterfall - bar per message             │
│    Color-coded by model, summary stats               │
│                                                      │
└──────────────────────────────────────────────────────┘
```

**Data**: `detailStore.fetchSession(id)` + `detailStore.fetchTimeline(id)`. Converts snake_case to camelCase.

**Components**:
| Component | Key Behavior |
|---|---|
| `SessionHeader` | Back button, project name, badges (branch, CLI version, permission mode), stats row (duration, messages, cost), extras row (files modified, compactions, thinking blocks, screenshots, cache hit rate) |
| `MessageList` | Scrollable, color-coded by type. Truncated by default, click to expand. |
| `SessionTimeline` | Custom ECharts gantt. 3 lanes with color coding. DataZoom slider for time range. Zoom buttons. Click for tooltip. |
| `SessionToolBreakdown` | Horizontal stacked bar (success green + errors red) |
| `SessionCostWaterfall` | Bar chart, one bar per message, model-color coded |

---

### 4. Timeline Full-Screen (`/sessions/:id/timeline`)

**Purpose**: Full-page version of session timeline for detailed analysis.

Simple layout: back link + 500px-height timeline chart. Handles direct navigation (fetches data if empty).

---

### 5. Live Monitor (`/live`)

**Purpose**: Real-time session monitoring via SSE.

```
┌──────────────────────────────────────────────────────┐
│  Connection: ● Connected (green pulsing dot)         │
├──────────────────────────────────────────────────────┤
│  SessionPicker (only if >1 session)                  │
│  [Session A ●active] [Session B ●active] [C ●idle]  │
├──────────────────────────────────────────────────────┤
│  LiveKpiBar                                          │
│  [Messages: 42] [Tokens In: 12K] [Tokens Out: 8K]   │
│  [Cost: $0.0567] [Tool Calls: 15]                   │
│  (each has hover tooltip explaining the metric)      │
├──────────────────────────────────────────────────────┤
│  TaskProgress                                        │
│  ✓ Read configuration files                          │
│  ⟳ Implementing authentication (spinner)             │
│  ○ Write unit tests                                  │
├──────────────────────────────────────────────────────┤
│  LiveMessageFeed (scrollable, auto-scroll)           │
│  [10:23:45] [user]      What is the main...          │
│  [10:23:47] [assistant]  I'll help you with...       │
│  [10:23:48] [tool_use]   Read src/main.ts            │
│  [10:23:49] [tool_result] (200 lines)                │
│  ...keeps last 200 messages                          │
│  [Resume auto-scroll ↓] button when scrolled up     │
└──────────────────────────────────────────────────────┘
```

**Data**: `useSSE('/api/live')` composable. Polls filesystem every 1.5s server-side. Auto-reconnects on error (3s delay).

**Components**:
| Component | Key Behavior |
|---|---|
| `SessionPicker` | Card grid. Each card: project name, state badge (active/idle/ended), click to filter. |
| `LiveKpiBar` | 5 metric cards with tooltips. Updates in real-time from SSE `stats:tick` events. |
| `TaskProgress` | Live todo list from `TodoWrite` tool events. States: pending (○), in_progress (⟳ spinner), completed (✓). |
| `LiveMessageFeed` | Scrolling list, auto-scroll to bottom. Pauses when user scrolls up. "Resume" button re-enables. Max 200 messages. Type badges color-coded. |

---

### 6. Agent (`/agent`)

**Purpose**: Interactive Claude Code session control from the browser.

**Two modes:**

**Setup Mode** (not connected):
```
┌──────────────────────────────────────────────────────┐
│  AgentStatusBar (disconnected state)                 │
├─────────────────────────┬────────────────────────────┤
│  AgentSetup             │  AgentSessionList           │
│  ┌───────────────────┐  │  Recent Sessions            │
│  │ Project Path:     │  │  ┌────────────────────────┐ │
│  │ [~/my-project   ] │  │  │ project-a    2m ago    │ │
│  │ Model: [Sonnet ▾] │  │  │ "Fix the login..."    │ │
│  │ Permission:       │  │  │ sonnet 4.5 · 34 msgs  │ │
│  │ ○ Default         │  │  │ 12K tokens · $0.0234  │ │
│  │ ● Accept Edits    │  │  │             Resume →   │ │
│  │ ○ Plan Mode       │  │  ├────────────────────────┤ │
│  │ Prompt:           │  │  │ project-b    1h ago    │ │
│  │ [What would you..│  │  │ ...                    │ │
│  │ [Start Session]   │  │  └────────────────────────┘ │
│  └───────────────────┘  │                            │
├─────────────────────────┴────────────────────────────┤
```

**Chat Mode** (connected):
```
┌──────────────────────────────────────────────────────┐
│  AgentStatusBar                                      │
│  ● Connected · Executing · $0.0234 · 1.2K tokens    │
│  [Model ▾] [Permission ▾] [Interrupt] [×]           │
├──────────────────────────────────────────────────────┤
│  AgentChat (scrollable, auto-scroll)                 │
│                                                      │
│                    ┌──────────────────┐               │
│                    │ User: Fix the    │  ← right      │
│                    │ login bug please │               │
│                    └──────────────────┘               │
│  ┌──────────────────────────────────┐                │
│  │ Assistant: I'll investigate the  │  ← left        │
│  │ login flow. Let me start by...  │                │
│  │ ┌────────────────────────────┐  │                │
│  │ │ ⚙ Read src/auth/login.ts ✓│  │  ← tool card  │
│  │ │ ▸ expand for details       │  │                │
│  │ └────────────────────────────┘  │                │
│  │ ┌────────────────────────────┐  │                │
│  │ │ ⚙ Edit src/auth/login.ts ⟳│  │  ← running    │
│  │ └────────────────────────────┘  │                │
│  └──────────────────────────────────┘                │
│                                                      │
│  [Jump to latest ↓]                                  │
├──────────────────────────────────────────────────────┤
│  AgentInput                                          │
│  [Type a message...                      ] [Send ▶]  │
└──────────────────────────────────────────────────────┘

┌──── AgentApprovalModal (overlay, when permission needed) ────┐
│  ┌────────────────────────────────────────────────┐          │
│  │  ⚠ Permission Required           [HIGH RISK]  │          │
│  │                                                │          │
│  │  Tool: Bash                                    │          │
│  │  ┌──────────────────────────────────────────┐  │          │
│  │  │ { "command": "rm -rf node_modules" }     │  │          │
│  │  └──────────────────────────────────────────┘  │          │
│  │                                                │          │
│  │  [Deny]                          [Allow ✓]     │          │
│  └────────────────────────────────────────────────┘          │
└──────────────────────────────────────────────────────────────┘
```

**Data**: `useAgentSocket` (WebSocket lifecycle) + `agentStore` (all conversation state).

**Components**:
| Component | Key Behavior |
|---|---|
| `AgentStatusBar` | Connection state pill (colored dot), session state label, total cost + tokens display, model dropdown, permission mode dropdown, Interrupt button (when executing), Disconnect button |
| `AgentSetup` | Form: project path input, model select, permission mode radios (3 options), prompt textarea, Start Session button. Resume toggle input. |
| `AgentSessionList` | Fetches 10 most recent sessions from REST API. Each card: project name, relative time, first prompt (truncated 100 chars), model badge, messages, tokens, cost. Click to resume. Refresh button with spin animation. |
| `AgentChat` | Scrollable container of `AgentMessageBubble` items. Auto-scroll (pauses on user scroll-up, "Jump to latest" button). |
| `AgentMessageBubble` | User messages: right-aligned, blue tint. Assistant: left-aligned, purple tint. System: centered. Markdown rendering for assistant text. Streaming cursor (blinking purple `│`) during generation. Inline `AgentToolCard` for each tool call. Token/cost meta at bottom. |
| `AgentToolCard` | Collapsible card per tool call. Status icons: spinner (running), checkmark (done), X (error), dot (pending). Expandable JSON input/output in monospace `<pre>` blocks (max 2000 chars, max 200px height). |
| `AgentInput` | Auto-resizing textarea (1-5 lines, max 120px). Enter to send, Shift+Enter for newline. Send icon button. Disabled when executing or waiting for approval. |
| `AgentApprovalModal` | Full-screen semi-transparent backdrop. Centered card. Risk level badge: low (green), medium (orange), high (red). Tool name heading, JSON params in code block. Deny/Allow buttons. Escape key closes. |

**Risk classification**: Read/Glob/Grep/Search → low (green). Edit/Write → medium (orange). Bash/Task/everything else → high (red).

---

### 7. Costs (`/costs`)

**Purpose**: Detailed cost analysis and forecasting.

```
┌──────────────────────────────────────────────────────┐
│  Section: Costs                                      │
├──────────────────────────────────────────────────────┤
│  CostOverview (3 KPI cards)                          │
│  [Total Cost: $12.34] [Avg/Session: $0.15]           │
│  [7-Day Trend: ↑12% (red) or ↓8% (green)]          │
├─────────────────────────┬────────────────────────────┤
│  CostByModel            │  CostByDay                 │
│  (stacked bar:          │  (line + area:             │
│   input + output cost   │   daily cost + 7-day avg)  │
│   per model)            │                            │
├─────────────────────────┴────────────────────────────┤
│  CostForecast (line chart)                           │
│  Actual history ── + Forecast 30d ┈┈ (orange dashed) │
├──────────────────────────────────────────────────────┤
│  Section: Cache Efficiency (if data available)       │
├──────────────────────────────────────────────────────┤
│  CacheEfficiencyKpis (3 cards)                       │
│  [Hit Rate: 45%] [Tokens Saved: 2.3M] [Savings: $1.23]│
├─────────────────────────┬────────────────────────────┤
│  CacheByDayChart        │  CacheByModelChart         │
│  (dual-axis: hit rate   │  (horizontal bar:          │
│   line + tokens bar)    │   hit rate by model)       │
└─────────────────────────┴────────────────────────────┘
```

**Data**: `costsStore.fetch()` + `cacheStore.fetch()` on mount.

---

### 8. Tools (`/tools`)

**Purpose**: Tool usage analytics and patterns.

```
┌──────────────────────────────────────────────────────┐
│  Section: Tools                                      │
├─────────────────────────┬────────────────────────────┤
│  ToolUsageChart         │  ToolErrorRate             │
│  (horizontal bar:       │  (donut pie:               │
│   top 10 tools by       │   distribution of tool     │
│   invocation count)     │   usage, top 6 + "Other")  │
├─────────────────────────┴────────────────────────────┤
│  ToolFrequencyTable (sortable)                       │
│  Tool Name | Invocations | Errors | Error% | Avg Tkns│
├──────────────────────────────────────────────────────┤
│  Section: Skills & Subagents                         │
├──────────────────────────────────────────────────────┤
│  SkillUsageSection                                   │
│  [skill-a ×12] [skill-b ×5] [skill-c ×3] (chips)    │
│  Each chip: deterministic accent color from name hash│
├──────────────────────────────────────────────────────┤
│  SubagentBreakdown (horizontal bar)                  │
└──────────────────────────────────────────────────────┘
```

**Data**: `toolsStore.fetch()` → parallel `GET /api/stats/tools` + `GET /api/stats/skills`.

---

### 9. Insights (`/insights`)

**Purpose**: Automated diagnostic findings about session behavior.

```
┌──────────────────────────────────────────────────────┐
│  Filters: [Severity ▾ All] [Category ▾ All]          │
│  Summary: 3 critical · 5 warnings · 12 rules · 45 total│
├──────────────────────────────────────────────────────┤
│  InsightGroupCard (grouped by rule)                  │
│  ┌────────────────────────────────────────────────┐  │
│  │ ⚠ WARNING · cost · Cost Spike Detected     ▼  │  │
│  │ 5 sessions with unusually high cost           │  │
│  │ Recommendation: Review these sessions...      │  │
│  │ ┌──────────────────────────────────────────┐  │  │
│  │ │ Session ID     | Metric   | Action       │  │  │
│  │ │ abc123...      | $3.45    | View →       │  │  │
│  │ │ def456...      | $2.89    | View →       │  │  │
│  │ │ [Show all 5 sessions]                    │  │  │
│  │ └──────────────────────────────────────────┘  │  │
│  └────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────┐  │
│  │ 🔴 CRITICAL · performance · Error Cascade  ▼  │  │
│  │ ...                                           │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
```

**Data**: `insightsStore.fetch()` → `GET /api/insights`. Filtered by severity/category locally.

**10 insight rules**: cost-spike, tool-loop, context-bloat, error-cascade, idle-session, model-mismatch, large-output, abandoned-session, cache-miss-rate, token-waste.

**Sorting**: critical → warning → info, then by affected session count descending.

---

### 10. Settings (`/settings`)

**Purpose**: Application configuration.

```
┌──────────────────────────────────────────────────────┐
│  Appearance                                          │
│  ○ Dark (default)  ○ Light  ○ High Contrast          │
│  (active option has blue border highlight)           │
├──────────────────────────────────────────────────────┤
│  Privacy                                             │
│  Privacy Mode [toggle switch]                        │
│  "When enabled, sensitive data is masked"            │
├──────────────────────────────────────────────────────┤
│  Info                                                │
│  Version: 0.1.0                                      │
│  Scan Directory: ~/.claude/projects                   │
└──────────────────────────────────────────────────────┘
```

Max-width 640px, centered. All settings persisted to localStorage.

---

## Design System

### Themes (via `data-theme` attribute on `<html>`)

| Token | Dark (default) | Light | High Contrast |
|---|---|---|---|
| `--color-bg-primary` | `#0f1117` | `#ffffff` | `#000000` |
| `--color-bg-secondary` | `#161822` | `#f8f9fa` | `#0a0a0a` |
| `--color-bg-tertiary` | `#1c1f2e` | `#f1f3f5` | `#141414` |
| `--color-bg-elevated` | `#232636` | `#ffffff` | `#1a1a1a` |
| `--color-bg-hover` | `#2a2d3e` | `#e9ecef` | `#262626` |
| `--color-text-primary` | `#e4e6f0` | `#212529` | `#ffffff` |
| `--color-text-secondary` | `#9ca0b4` | `#495057` | `#d4d4d4` |
| `--color-text-tertiary` | `#6b6f83` | `#868e96` | `#a3a3a3` |
| `--color-accent-blue` | `#60a5fa` | `#3b82f6` | `#93c5fd` |
| `--color-accent-purple` | `#a78bfa` | `#7c3aed` | `#c4b5fd` |
| `--color-accent-green` | `#4ade80` | `#16a34a` | `#86efac` |
| `--color-accent-orange` | `#fb923c` | `#ea580c` | `#fdba74` |
| `--color-accent-red` | `#f87171` | `#dc2626` | `#fca5a5` |
| `--color-accent-cyan` | `#22d3ee` | `#0891b2` | `#67e8f9` |

6 chart colors, semantic colors (success/warning/error/info), shadows that adapt per theme.

### Spacing & Typography
- **4px base grid**: `$space-1` (4px) through `$space-16` (64px)
- **Font sizes**: xs=12px, sm=13px, base=14px, md=16px, lg=18px, xl=20px, 2xl=24px, 3xl=30px
- **Font weights**: normal=400, medium=500, semibold=600, bold=700
- **Fonts**: Inter (body), JetBrains Mono (code/monospace)
- **Border radii**: sm=4px, md=6px, lg=8px, xl=12px, full=9999px

### Layout Constants
- Sidebar: 240px expanded / 56px collapsed
- KPI bar height: 64px
- Header height: 48px

### Reusable SCSS Patterns
- `@include card` — elevated background + border + border-radius-lg + shadow-sm
- `@include custom-scrollbar` — 6px thin webkit scrollbar
- `@include transition($props...)` — 200ms ease transitions
- `@include focus-ring` — 2px indigo outline on focus-visible
- `@include truncate` — text-overflow ellipsis
- `@include line-clamp($lines)` — multi-line truncation
- `.skeleton` — shimmer loading placeholder animation
- `.animate-fade-in`, `.animate-slide-in`, `.animate-pulse`

---

## Common UX Patterns

1. **Loading**: Skeleton shimmer placeholders on all data pages
2. **Errors**: Card with error message + retry button → calls store's `fetch()`
3. **Empty states**: "No data available" centered text
4. **Auto-scroll with override**: LiveMessageFeed and AgentChat auto-scroll but pause when user scrolls up; "Resume" / "Jump to latest" button re-enables
5. **Expandable content**: Messages and insight groups truncated by default, click to expand
6. **Column persistence**: Sessions table saves column visibility to localStorage
7. **Theme persistence**: Settings store watches theme and persists to localStorage; applied immediately via `data-theme` on `<html>`
8. **Streaming**: Agent chat shows blinking purple cursor during generation, content appends character-by-character
9. **Approval modal**: Full-screen backdrop with centered modal; risk-level color-coded badge (green/orange/red)
10. **Virtual scrolling**: Sessions table uses TanStack Virtual for large lists
11. **Sidebar collapse**: Persisted to localStorage; icon-only mode
12. **Timeline zoom**: Zoom In/Out/Reset buttons + DataZoom drag slider
13. **Tool cards**: Inline collapsible cards within agent messages show tool call input/output

---

## API Surface Summary

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Health check + session count |
| `/api/sessions` | GET | Paginated/filtered session list |
| `/api/sessions/:id` | GET | Single session + all messages |
| `/api/sessions/:id/timeline` | GET | Timeline events from raw JSONL |
| `/api/stats/overview` | GET | Dashboard KPIs + daily activity |
| `/api/stats/daily` | GET | Daily activity breakdown |
| `/api/stats/models` | GET | Model usage stats + by-day breakdown |
| `/api/stats/tools` | GET | Tool invocation/error stats |
| `/api/stats/skills` | GET | Skill + subagent usage |
| `/api/stats/costs` | GET | Cost breakdown + forecast |
| `/api/stats/cache` | GET | Cache efficiency stats |
| `/api/insights` | GET | Diagnostic insights |
| `/api/export/csv` | GET | CSV download |
| `/api/export/json` | GET | JSON download |
| `/api/export/anonymized` | GET | Anonymized JSON download |
| `/api/live` | GET (SSE) | Real-time session monitoring stream |
| `/api/agent/models` | GET | Available Claude models |
| `/api/agent/ws` | GET (WS) | Interactive agent WebSocket |

---

## Data Model (SQLite)

### `sessions` table
id, project_path, git_branch, first_prompt, message_count, created_at, modified_at, duration_ms, file_path, file_mtime, cli_version, permission_mode, slug

### `messages` table
id, session_id (FK), type, timestamp, parent_uuid, model, tool_name, input_tokens, output_tokens, cache_read_tokens, cache_creation_tokens, cost_usd, is_error, content_preview

### `session_stats` table
session_id (FK), total_input_tokens, total_output_tokens, total_cache_read_tokens, total_cache_creation_tokens, cache_hit_rate, total_cost_usd, tool_call_count, error_count, models_used (JSON), unique_tools (JSON), compaction_count, files_modified_count, skills_used (JSON), thinking_block_count, image_count
