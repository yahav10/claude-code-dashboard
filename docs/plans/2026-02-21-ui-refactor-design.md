# UI Refactor Design — CSI Dashboard

**Date:** 2026-02-21
**Status:** Approved
**Approach:** Layer-by-Layer (4 Phases)

## Context

Refactoring the Claude Session Intelligence web dashboard UI based on a set of 10 design mockup images. The refactor introduces glassmorphism, a global header bar, sidebar section groups, enhanced KPI cards with icons, terminal-style log panels, redesigned approval modals, and per-page layout improvements across all 10 pages.

## Design Tokens

New tokens added to the existing system:

```
Dark theme:
  --color-bg-glass:        rgba(35, 38, 54, 0.6)
  --color-bg-glass-border: rgba(42, 45, 62, 0.8)
  --color-bg-terminal:     #0a0c12
  --color-bg-terminal-bar: #161822

Light theme:
  --color-bg-glass:        rgba(255, 255, 255, 0.7)
  --color-bg-glass-border: rgba(222, 226, 230, 0.8)
  --color-bg-terminal:     #f1f3f5
  --color-bg-terminal-bar: #e9ecef

High-contrast theme:
  --color-bg-glass:        rgba(26, 26, 26, 0.8)
  --color-bg-glass-border: rgba(64, 64, 64, 0.9)
  --color-bg-terminal:     #0a0a0a
  --color-bg-terminal-bar: #141414
```

Existing palette unchanged — already matches designs.

## New Mixin

```scss
@mixin glass {
  background: var(--color-bg-glass);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--color-bg-glass-border);
  border-radius: $radius-lg;
  box-shadow: var(--shadow-sm);
}
```

Existing `@mixin card` unchanged. Components opt-in to glass by replacing `@include card` with `@include glass` where appropriate.

---

## Phase 1: Design System Foundation

**Files:** `_tokens.scss`, `_mixins.scss`

- Add `--color-bg-glass`, `--color-bg-glass-border`, `--color-bg-terminal`, `--color-bg-terminal-bar` to all 3 themes
- Add `@mixin glass` to `_mixins.scss`
- No visible changes until Phase 2 consumes these

---

## Phase 2: App Shell

### New: `TheHeader.vue`

Global header bar inserted into `AppShell.vue` above `TheKpiBar`.

```
┌──────────────────────────────────────────────────────────────┐
│  [Page Title]   [● LIVE SYSTEM]    [🔍 Search...]  [🔔] [❓] │
└──────────────────────────────────────────────────────────────┘
```

- Left: Dynamic page title (from route meta) + live badge (green pill, pulsing dot, "N LIVE SESSIONS") when active
- Center: Search input with glassmorphism styling. Submit navigates to `/sessions?q=<term>`
- Right: Notification bell icon + help icon (placeholder, no dropdown yet)
- Height: 48px, `@include glass`

### New: `TheFooter.vue`

Minimal footer at bottom of `app-shell__main`.

```
© 2024 Claude Session Intelligence v4.2.0   [All Green ●]
```

- Left: Copyright + version
- Right: System status indicator (green dot + text)
- Height: ~32px, `$font-xs`, `--color-text-tertiary`, subtle border-top

### Updated: `AppShell.vue`

```
TheSidebar
.app-shell__main
  TheHeader          ← NEW
  TheKpiBar
  .app-shell__content
    <router-view />
  TheFooter          ← NEW
```

### Updated: `TheSidebar.vue`

Section groups with labels:

```
CSI  [«]
─────────
Dashboard
Sessions
Live
Agent

ANALYTICS
Costs
Tools
Insights

SYSTEM
Settings
```

- Section labels: `$font-xs`, uppercase, `--color-text-tertiary`, `letter-spacing: 0.08em`
- Active nav item: 3px left accent border in `--color-accent-purple` (in addition to background change)
- Labels hide when collapsed

### Updated: `KpiCard.vue`

New props: `icon: string` (SVG path), `change: number` (percentage).

```
┌─────────────────────┐
│  [📊]    +12% ↑     │
│  SESSIONS           │
│  508                │
└─────────────────────┘
```

- Icon circle: 32x32px, `$radius-full`, accent color at 15% opacity bg, icon stroke in accent color
- Change badge: Colored pill (green=up, red=down, gray=flat) with arrow + percentage

---

## Phase 3: Shared Components

### New: `TerminalPanel.vue`

```
┌─● ● ●── LIVE_FEED_STREAM.log ──────── + 344ms ─┐
│  [14:20:01] USER   What are the emerging...      │
│  [14:20:05] TOOL   executing: brave_search(...)  │
│  [14:20:08] ASSISTANT  Based on recent data...   │
└──────────────────────────────────────────────────┘
```

- Title bar: `--color-bg-terminal-bar`, traffic-light dots, filename, optional metadata
- Body: `--color-bg-terminal`, JetBrains Mono, `$font-sm`
- Props: `title`, `entries: TerminalEntry[]`, `metadata?: string`

### New: `StatusBadge.vue`

```
[● Success]  [● Error]  [CRITICAL]  [● Live]
```

- Props: `label`, `variant: 'success' | 'error' | 'warning' | 'info' | 'live' | 'critical' | 'neutral'`
- Pill shape, colored bg at 15% opacity, optional pulsing dot

### New: `DateRangePicker.vue`

```
[Last 24h] [7d] [30d] [📅]
```

- Preset pill toggle buttons + calendar icon for custom range
- Emits: `@change` with `{ from, to }`

### New: `TablePagination.vue`

```
Showing 1-50 of 12,482    ROWS PER PAGE [50▾]    [|<][<] 1 [2] 3 [>][>|]
```

- Props: `total`, `page`, `pageSize`, `pageSizes: number[]`
- Emits: `@update:page`, `@update:pageSize`

### Redesigned: `AgentApprovalModal.vue`

- Top accent bar: 4px, red/orange/green by risk level
- Action list with category icons (delete, modify, execute)
- Warning callout box (red tint) with impact description
- Buttons: "Deny" (ghost) + "Allow Action" (accent)
- Footer: "CSI SECURITY PROTOCOL" text

### Redesigned: `AgentSetup.vue`

- Permission mode: 3 selectable icon cards (lock=Restricted, key=Manual, lightning=Auto)
- Selected card: purple border + tint
- Start button: full-width, 48px, purple accent
- Project path input: folder icon prefix

---

## Phase 4: Per-Page Updates

### Dashboard

- Chart cards get subtitles
- "This Week" time range toggle on Daily Activity
- Recent Sessions table: project color badges, relative time, status badges, "View All" link
- 5th KPI card: "Active Status" with broadcast icon + live count

### Sessions

- Full-width search bar above filters
- `DateRangePicker` replaces date inputs
- Project column: colored badges with abbreviation
- Date column: two-line (relative bold + absolute xs)
- Cost column: green accent
- Duration column: inline progress bar
- Status column: `StatusBadge` (Success/Error/Timeout)
- `TablePagination` replaces current pagination

### Live Monitor

- 2-column grid layout: left (session list + task progress), right (terminal feed)
- Session cards: named by project, working directory, connection icon
- Active session: purple left border
- `TerminalPanel` replaces `LiveMessageFeed`
- Task Progress below session list, vertical timeline with connected dots

### Costs

- Time range toggle: 7D/30D/90D pills in header
- Section divider: "Cache Efficiency" centered label on horizontal rule
- Chart annotations: "Peak Today $84.20" markPoint on projection chart
- Recommendation card: italic blockquote styling
- "Top Sessions by Cost" table at bottom

### Tools

- Subtitle below page title
- Time range toggle: 24h/7d/30d pills
- Table search input in `ToolFrequencyTable` header
- Error % column: inline mini horizontal bar
- Trend column: arrow icons (↗/→/↘) color-coded
- Donut center label: "94.2% GLOBAL SUCCESS" + counts

### Insights

- 4 KPI cards: Critical, Warnings, Active Rules, Total Events
- Severity filter pills with colored icons + search
- "Export Report" button in header
- Two-panel expanded cards: left (recommendation + action button), right (affected sessions table)
- Diagnostic context block: key-value pairs (Source, First Seen, Error Code)
- Action buttons: "AUTO-ROLLBACK", "DEBUG LOGS"
- "Load More Insights" pagination button

---

## Files Summary

### New Files (8)

| File | Purpose |
|------|---------|
| `components/TheHeader.vue` | Global header bar |
| `components/TheFooter.vue` | Minimal footer |
| `components/TerminalPanel.vue` | Reusable terminal-style log panel |
| `components/StatusBadge.vue` | Unified status/severity badge |
| `components/DateRangePicker.vue` | Date range filter with presets |
| `components/TablePagination.vue` | Enhanced table pagination |
| `components/live/LiveTerminalFeed.vue` | Terminal-wrapped message feed (extends TerminalPanel) |
| `components/insights/InsightDiagnosticContext.vue` | Diagnostic context key-value block |

### Modified Files (~25)

| File | Changes |
|------|---------|
| `assets/styles/_tokens.scss` | Add glass + terminal tokens (all 3 themes) |
| `assets/styles/_mixins.scss` | Add `@mixin glass` |
| `layouts/AppShell.vue` | Insert TheHeader + TheFooter |
| `components/TheSidebar.vue` | Section groups, active left border |
| `components/KpiCard.vue` | Icon prop, change badge prop |
| `components/TheKpiBar.vue` | Pass icon + change props to KpiCards |
| `components/agent/AgentApprovalModal.vue` | Full redesign |
| `components/agent/AgentSetup.vue` | Icon cards, large start button |
| `pages/DashboardPage.vue` | Chart subtitles, Active Status KPI, Recent Sessions enhancements |
| `pages/SessionsPage.vue` | Search bar, DateRangePicker, table columns |
| `components/sessions/SessionFilters.vue` | Replace date inputs with DateRangePicker |
| `components/sessions/SessionTable.vue` | Project badges, duration bars, status badges, new pagination |
| `pages/LiveMonitorPage.vue` | 2-col layout, terminal feed |
| `components/live/LiveMessageFeed.vue` | Refactor to use TerminalPanel |
| `components/live/TaskProgress.vue` | Vertical timeline styling |
| `components/live/SessionPicker.vue` | Project naming, accent borders |
| `pages/CostsPage.vue` | Time range toggle, section dividers, top sessions table |
| `components/costs/CostForecast.vue` | Peak annotation markPoint |
| `pages/ToolsPage.vue` | Subtitle, time range toggle |
| `components/tools/ToolFrequencyTable.vue` | Search, error % bars, trend arrows |
| `components/tools/ToolErrorRate.vue` | Center label |
| `pages/InsightsPage.vue` | KPI cards, export button, filter pills |
| `components/InsightGroupCard.vue` | Two-panel layout, diagnostic context, action buttons |
| `router/index.ts` | Add route meta for page titles |
