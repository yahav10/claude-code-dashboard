# UI Refactor Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Refactor the CSI dashboard UI across 4 phases — design tokens, app shell, shared components, and per-page updates — to match the approved design mockups with glassmorphism, a global header, enhanced KPI cards, terminal-style panels, and full page redesigns.

**Architecture:** Layer-by-layer approach. Phase 1 establishes CSS foundation (new tokens + glass mixin). Phase 2 restructures the app shell (header, footer, sidebar groups). Phase 3 builds reusable shared components (TerminalPanel, StatusBadge, DateRangePicker, TablePagination, redesigned AgentApprovalModal and AgentSetup). Phase 4 updates each page to consume these new primitives.

**Tech Stack:** Vue 3, TypeScript, SCSS (custom design system), Apache ECharts, TanStack Table/Virtual, Pinia

**Project root:** `/Users/tomyahav/claude-session-intelligence`
**Web app root:** `/Users/tomyahav/claude-session-intelligence/apps/web`

---

## Phase 1: Design System Foundation

### Task 1: Add Glass + Terminal Tokens

**Files:**
- Modify: `apps/web/src/assets/styles/_tokens.scss`

**Step 1: Add dark theme glass tokens**

At the end of the dark theme block (before the closing `}` around L55), add:

```scss
  // Glass + Terminal
  --color-bg-glass:        rgba(35, 38, 54, 0.6);
  --color-bg-glass-border: rgba(42, 45, 62, 0.8);
  --color-bg-terminal:     #0a0c12;
  --color-bg-terminal-bar: #161822;
```

**Step 2: Add light theme glass tokens**

At the end of the light theme block (before the closing `}` around L102), add:

```scss
  // Glass + Terminal
  --color-bg-glass:        rgba(255, 255, 255, 0.7);
  --color-bg-glass-border: rgba(222, 226, 230, 0.8);
  --color-bg-terminal:     #f1f3f5;
  --color-bg-terminal-bar: #e9ecef;
```

**Step 3: Add high-contrast theme glass tokens**

At the end of the high-contrast theme block (before the closing `}` around L149), add:

```scss
  // Glass + Terminal
  --color-bg-glass:        rgba(26, 26, 26, 0.8);
  --color-bg-glass-border: rgba(64, 64, 64, 0.9);
  --color-bg-terminal:     #0a0a0a;
  --color-bg-terminal-bar: #141414;
```

**Step 4: Verify build**

Run: `cd apps/web && pnpm run build`
Expected: SUCCESS with zero errors

**Step 5: Commit**

```bash
git add apps/web/src/assets/styles/_tokens.scss
git commit -m "style: add glass and terminal CSS tokens to all 3 themes"
```

---

### Task 2: Add Glass Mixin

**Files:**
- Modify: `apps/web/src/assets/styles/_mixins.scss`

**Step 1: Add glass mixin after the card mixin (after L75)**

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

**Step 2: Verify build**

Run: `cd apps/web && pnpm run build`
Expected: SUCCESS

**Step 3: Commit**

```bash
git add apps/web/src/assets/styles/_mixins.scss
git commit -m "style: add @mixin glass for glassmorphism effect"
```

---

## Phase 2: App Shell

### Task 3: Create TheHeader Component

**Files:**
- Create: `apps/web/src/components/TheHeader.vue`

**Step 1: Create the component**

```vue
<template>
  <header class="app-header">
    <div class="app-header__left">
      <h1 class="app-header__title">{{ pageTitle }}</h1>
      <div v-if="hasLive" class="app-header__live-badge">
        <span class="app-header__live-dot"></span>
        <span>{{ liveStore.activeSessions.length }} LIVE SESSIONS</span>
      </div>
    </div>

    <div class="app-header__center">
      <div class="app-header__search">
        <svg class="app-header__search-icon" width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="6" cy="6" r="5" stroke="currentColor" stroke-width="1.5"/>
          <path d="M10 10l3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <input
          v-model="searchQuery"
          class="app-header__search-input"
          type="text"
          placeholder="Search sessions, models, or costs..."
          @keydown.enter="handleSearch"
        />
      </div>
    </div>

    <div class="app-header__right">
      <button class="app-header__icon-btn" title="Notifications">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 1.5a4 4 0 014 4v3l1.5 2H2.5L4 8.5v-3a4 4 0 014-4z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M6 12.5a2 2 0 004 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
      <button class="app-header__icon-btn" title="Help">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.5"/>
          <path d="M6 6a2 2 0 013.5 1.5c0 1-1.5 1-1.5 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <circle cx="8" cy="12" r="0.5" fill="currentColor"/>
        </svg>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLiveStore } from '../stores/live';

const route = useRoute();
const router = useRouter();
const liveStore = useLiveStore();

const searchQuery = ref('');
const hasLive = computed(() => liveStore.activeSessions.length > 0);

const pageTitles: Record<string, string> = {
  dashboard: 'Overview',
  sessions: 'Sessions',
  'session-detail': 'Session Detail',
  timeline: 'Timeline',
  live: 'Live Monitor',
  agent: 'Agent',
  costs: 'Costs & Analytics',
  tools: 'Tools & Skills',
  insights: 'Insights & Diagnostics',
  settings: 'Settings',
};

const pageTitle = computed(() => {
  const name = route.name as string;
  return pageTitles[name] ?? 'CSI';
});

function handleSearch() {
  if (searchQuery.value.trim()) {
    router.push({ path: '/sessions', query: { q: searchQuery.value.trim() } });
    searchQuery.value = '';
  }
}
</script>

<style lang="scss" scoped>
.app-header {
  @include glass;
  border-radius: 0;
  border-left: none;
  border-right: none;
  border-top: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 $space-4;
  height: $header-height;
  flex-shrink: 0;
  gap: $space-4;
  z-index: $z-sticky;

  &__left {
    display: flex;
    align-items: center;
    gap: $space-3;
    flex-shrink: 0;
  }

  &__title {
    font-size: $font-lg;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    margin: 0;
  }

  &__live-badge {
    display: inline-flex;
    align-items: center;
    gap: $space-1;
    padding: $space-1 $space-2;
    border-radius: $radius-full;
    background: rgba(74, 222, 128, 0.15);
    border: 1px solid rgba(74, 222, 128, 0.3);
    color: var(--color-success);
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    letter-spacing: 0.03em;
  }

  &__live-dot {
    width: 6px;
    height: 6px;
    border-radius: $radius-full;
    background: var(--color-success);
    animation: pulse 2s ease-in-out infinite;
  }

  &__center {
    flex: 1;
    max-width: 480px;
  }

  &__search {
    display: flex;
    align-items: center;
    gap: $space-2;
    padding: $space-1 $space-3;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-full;
    @include transition(border-color);

    &:focus-within {
      border-color: var(--color-border-focus);
    }
  }

  &__search-icon {
    color: var(--color-text-tertiary);
    flex-shrink: 0;
  }

  &__search-input {
    flex: 1;
    background: transparent;
    border: none;
    outline: none;
    color: var(--color-text-primary);
    font-size: $font-sm;

    &::placeholder {
      color: var(--color-text-tertiary);
    }
  }

  &__right {
    display: flex;
    align-items: center;
    gap: $space-1;
    flex-shrink: 0;
  }

  &__icon-btn {
    padding: $space-2;
    border-radius: $radius-md;
    color: var(--color-text-secondary);
    @include transition(background, color);
    @include focus-ring;

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
</style>
```

**Step 2: Verify build**

Run: `cd apps/web && pnpm run build`
Expected: SUCCESS

**Step 3: Commit**

```bash
git add apps/web/src/components/TheHeader.vue
git commit -m "feat: add TheHeader global header bar component"
```

---

### Task 4: Create TheFooter Component

**Files:**
- Create: `apps/web/src/components/TheFooter.vue`

**Step 1: Create the component**

```vue
<template>
  <footer class="app-footer">
    <span class="app-footer__copyright">
      &copy; {{ year }} Claude Session Intelligence v{{ version }}
    </span>
    <span class="app-footer__status">
      <span class="app-footer__status-dot"></span>
      All Green
    </span>
  </footer>
</template>

<script setup lang="ts">
const year = new Date().getFullYear();
const version = '4.2.0';
</script>

<style lang="scss" scoped>
.app-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: $space-2 $space-4;
  border-top: 1px solid var(--color-border-primary);
  flex-shrink: 0;
  font-size: $font-xs;
  color: var(--color-text-tertiary);

  &__status {
    display: inline-flex;
    align-items: center;
    gap: $space-1;
  }

  &__status-dot {
    width: 6px;
    height: 6px;
    border-radius: $radius-full;
    background: var(--color-success);
  }
}
</style>
```

**Step 2: Commit**

```bash
git add apps/web/src/components/TheFooter.vue
git commit -m "feat: add TheFooter minimal footer component"
```

---

### Task 5: Update AppShell Layout

**Files:**
- Modify: `apps/web/src/layouts/AppShell.vue`

**Step 1: Add TheHeader and TheFooter to the template**

Replace the entire template (L1-13) with:

```vue
<template>
  <div class="app-shell">
    <TheSidebar />
    <div class="app-shell__main">
      <TheHeader />
      <TheKpiBar />
      <div class="app-shell__content">
        <ErrorBoundary>
          <router-view />
        </ErrorBoundary>
      </div>
      <TheFooter />
    </div>
  </div>
</template>
```

**Step 2: Update the script imports (L15-19)**

Replace with:

```vue
<script setup lang="ts">
import TheSidebar from '../components/TheSidebar.vue';
import TheHeader from '../components/TheHeader.vue';
import TheKpiBar from '../components/TheKpiBar.vue';
import TheFooter from '../components/TheFooter.vue';
import ErrorBoundary from '../components/ErrorBoundary.vue';
</script>
```

**Step 3: Verify build**

Run: `cd apps/web && pnpm run build`
Expected: SUCCESS

**Step 4: Commit**

```bash
git add apps/web/src/layouts/AppShell.vue
git commit -m "feat: integrate TheHeader and TheFooter into AppShell"
```

---

### Task 6: Update TheSidebar with Section Groups

**Files:**
- Modify: `apps/web/src/components/TheSidebar.vue`

**Step 1: Replace the navItems array (L33-42) with grouped structure**

Replace the `const navItems` block with:

```typescript
interface NavSection {
  label?: string;
  items: Array<{ path: string; label: string; icon: string }>;
}

const navSections: NavSection[] = [
  {
    items: [
      { path: '/', label: 'Dashboard', icon: '<rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="11" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="2" y="11" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="11" y="11" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/>' },
      { path: '/sessions', label: 'Sessions', icon: '<path d="M3 4h12M3 9h12M3 14h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' },
      { path: '/live', label: 'Live', icon: '<circle cx="9" cy="9" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M4.5 4.5a6.36 6.36 0 010 9M13.5 4.5a6.36 6.36 0 010 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' },
      { path: '/agent', label: 'Agent', icon: '<path d="M4 4h10v8H4z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 12v3M11 12v3M2 15h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M7 7h1M10 7h1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
    ],
  },
  {
    label: 'ANALYTICS',
    items: [
      { path: '/costs', label: 'Costs', icon: '<path d="M9 2v14M5 5h6a2 2 0 010 4H6a2 2 0 000 4h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' },
      { path: '/tools', label: 'Tools', icon: '<path d="M10.5 2.5l5 5-9 9H2v-4.5l9-9z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' },
      { path: '/insights', label: 'Insights', icon: '<path d="M9 2a7 7 0 107 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M9 6v4l3 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { path: '/settings', label: 'Settings', icon: '<circle cx="9" cy="9" r="2.5" stroke="currentColor" stroke-width="1.5"/><path d="M9 1v2M9 15v2M1 9h2M15 9h2M3.3 3.3l1.4 1.4M13.3 13.3l1.4 1.4M3.3 14.7l1.4-1.4M13.3 4.7l1.4-1.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' },
    ],
  },
];
```

**Step 2: Update the template nav section (L13-18)**

Replace the `<div class="sidebar__nav">` block with:

```html
    <div class="sidebar__nav">
      <template v-for="(section, sIdx) in navSections" :key="sIdx">
        <span v-if="section.label && !collapsed" class="sidebar__section-label">{{ section.label }}</span>
        <router-link
          v-for="item in section.items"
          :key="item.path"
          :to="item.path"
          class="sidebar__link"
          active-class="sidebar__link--active"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" v-html="item.icon"></svg>
          <span v-if="!collapsed" class="sidebar__label">{{ item.label }}</span>
        </router-link>
      </template>
    </div>
```

**Step 3: Add section label styles and active left border**

In the `<style>` section, add after the `&__nav` block (around L86-91):

```scss
  &__section-label {
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    padding: $space-3 $space-3 $space-1;
  }
```

And update the `&__link--active` block (around L111-114) to add a left border:

```scss
    &--active {
      background: var(--color-bg-active);
      color: var(--color-accent-blue);
      border-left: 3px solid var(--color-accent-purple);
    }
```

**Step 4: Verify build**

Run: `cd apps/web && pnpm run build`
Expected: SUCCESS

**Step 5: Commit**

```bash
git add apps/web/src/components/TheSidebar.vue
git commit -m "feat: add sidebar section groups and active left accent border"
```

---

### Task 7: Enhance KpiCard with Icon and Change Badge

**Files:**
- Modify: `apps/web/src/components/KpiCard.vue`

**Step 1: Update the template (L1-10)**

Replace with:

```vue
<template>
  <div class="kpi-card" :style="accentStyle">
    <div class="kpi-card__accent"></div>
    <div class="kpi-card__body">
      <div class="kpi-card__top-row">
        <div v-if="icon" class="kpi-card__icon" :style="iconStyle">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" v-html="icon"></svg>
        </div>
        <span
          v-if="change !== undefined && change !== null"
          class="kpi-card__change"
          :class="changeClass"
        >
          {{ changeArrow }}{{ Math.abs(change).toFixed(1) }}%
        </span>
      </div>
      <span class="kpi-card__label">{{ label }}</span>
      <span class="kpi-card__value">{{ formattedValue }}</span>
      <span v-if="subtext" class="kpi-card__subtext">{{ subtext }}</span>
    </div>
  </div>
</template>
```

**Step 2: Add new props and computed values in the script (L12-49)**

Add to the props interface (alongside existing `label`, `value`, `format`, `subtext`, `accent`):

```typescript
const props = defineProps<{
  label: string;
  value: number;
  format?: 'number' | 'currency' | 'tokens' | 'duration';
  subtext?: string;
  accent?: string;
  icon?: string;
  change?: number;
}>();
```

Add computed properties:

```typescript
const iconStyle = computed(() => ({
  background: props.accent ? `${props.accent}22` : undefined,
  color: props.accent,
}));

const changeClass = computed(() => {
  if (!props.change) return 'kpi-card__change--flat';
  return props.change > 0 ? 'kpi-card__change--up' : 'kpi-card__change--down';
});

const changeArrow = computed(() => {
  if (!props.change) return '';
  return props.change > 0 ? '↑' : '↓';
});
```

**Step 3: Add styles for icon and change badge**

Add to the `<style>` section:

```scss
  &__top-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__icon {
    width: 32px;
    height: 32px;
    border-radius: $radius-full;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__change {
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    padding: 2px $space-2;
    border-radius: $radius-full;
    white-space: nowrap;

    &--up {
      color: var(--color-accent-green);
      background: rgba(74, 222, 128, 0.15);
    }

    &--down {
      color: var(--color-accent-red);
      background: rgba(248, 113, 113, 0.15);
    }

    &--flat {
      color: var(--color-text-tertiary);
      background: var(--color-bg-hover);
    }
  }
```

**Step 4: Verify build**

Run: `cd apps/web && pnpm run build`
Expected: SUCCESS

**Step 5: Commit**

```bash
git add apps/web/src/components/KpiCard.vue
git commit -m "feat: add icon and change badge props to KpiCard"
```

---

### Task 8: Update TheKpiBar to Pass Icons and Changes

**Files:**
- Modify: `apps/web/src/components/TheKpiBar.vue`

**Step 1: Update the KpiCard usages in template (L3-6)**

Replace with:

```vue
    <KpiCard
      label="Sessions"
      :value="stats?.totalSessions ?? 0"
      accent="var(--color-accent-blue)"
      icon='<rect x="2" y="2" width="12" height="10" rx="1" stroke="currentColor" stroke-width="1.5"/><path d="M5 7h6M5 9.5h4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>'
    />
    <KpiCard
      label="Total Cost"
      :value="stats?.totalCostUsd ?? 0"
      format="currency"
      accent="var(--color-accent-purple)"
      icon='<path d="M8 2v12M5 4.5h5a2 2 0 010 3.5H5.5a2 2 0 000 3.5h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
    />
    <KpiCard
      label="Total Tokens"
      :value="(stats?.totalInputTokens ?? 0) + (stats?.totalOutputTokens ?? 0)"
      format="tokens"
      accent="var(--color-accent-cyan)"
      icon='<path d="M2 8h4l2-5 3 10 2-5h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
    />
    <KpiCard
      label="Avg Cost / Session"
      :value="stats?.avgCostPerSession ?? 0"
      format="currency"
      accent="var(--color-accent-orange)"
      icon='<circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><path d="M8 4v4l3 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
    />
```

**Step 2: Verify build**

Run: `cd apps/web && pnpm run build`
Expected: SUCCESS

**Step 3: Commit**

```bash
git add apps/web/src/components/TheKpiBar.vue
git commit -m "feat: pass icon SVGs to KpiCard instances in TheKpiBar"
```

---

## Phase 3: Shared Components

### Task 9: Create StatusBadge Component

**Files:**
- Create: `apps/web/src/components/StatusBadge.vue`

**Step 1: Create the component**

```vue
<template>
  <span class="status-badge" :class="`status-badge--${variant}`">
    <span v-if="dot" class="status-badge__dot"></span>
    {{ label }}
  </span>
</template>

<script setup lang="ts">
defineProps<{
  label: string;
  variant: 'success' | 'error' | 'warning' | 'info' | 'live' | 'critical' | 'neutral';
  dot?: boolean;
}>();
</script>

<style lang="scss" scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: $space-1;
  padding: 2px $space-2;
  border-radius: $radius-full;
  font-size: $font-xs;
  font-weight: $font-weight-semibold;
  white-space: nowrap;
  line-height: 1;

  &__dot {
    width: 6px;
    height: 6px;
    border-radius: $radius-full;
    flex-shrink: 0;
  }

  &--success {
    color: var(--color-accent-green);
    background: rgba(74, 222, 128, 0.15);

    .status-badge__dot { background: var(--color-accent-green); }
  }

  &--error {
    color: var(--color-accent-red);
    background: rgba(248, 113, 113, 0.15);

    .status-badge__dot { background: var(--color-accent-red); }
  }

  &--warning {
    color: var(--color-accent-orange);
    background: rgba(251, 146, 60, 0.15);

    .status-badge__dot { background: var(--color-accent-orange); }
  }

  &--info {
    color: var(--color-accent-blue);
    background: rgba(96, 165, 250, 0.15);

    .status-badge__dot { background: var(--color-accent-blue); }
  }

  &--live {
    color: var(--color-success);
    background: rgba(74, 222, 128, 0.15);

    .status-badge__dot {
      background: var(--color-success);
      animation: pulse 2s ease-in-out infinite;
    }
  }

  &--critical {
    color: var(--color-accent-red);
    background: rgba(248, 113, 113, 0.2);
    font-weight: $font-weight-bold;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  &--neutral {
    color: var(--color-text-secondary);
    background: var(--color-bg-hover);

    .status-badge__dot { background: var(--color-text-tertiary); }
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
</style>
```

**Step 2: Commit**

```bash
git add apps/web/src/components/StatusBadge.vue
git commit -m "feat: add StatusBadge reusable component"
```

---

### Task 10: Create TerminalPanel Component

**Files:**
- Create: `apps/web/src/components/TerminalPanel.vue`

**Step 1: Create the component**

```vue
<template>
  <div class="terminal">
    <div class="terminal__bar">
      <div class="terminal__dots">
        <span class="terminal__dot terminal__dot--red"></span>
        <span class="terminal__dot terminal__dot--yellow"></span>
        <span class="terminal__dot terminal__dot--green"></span>
      </div>
      <span class="terminal__title">{{ title }}</span>
      <span v-if="metadata" class="terminal__metadata">{{ metadata }}</span>
    </div>
    <div ref="bodyRef" class="terminal__body" @scroll="onScroll">
      <div v-if="entries.length === 0" class="terminal__empty">
        Waiting for data...
      </div>
      <div v-for="(entry, i) in entries" :key="i" class="terminal__line">
        <span class="terminal__time">{{ entry.time }}</span>
        <span v-if="entry.badge" class="terminal__badge" :class="`terminal__badge--${entry.badge}`">
          {{ entry.badge.toUpperCase() }}
        </span>
        <span class="terminal__text" :class="{ 'terminal__text--dim': entry.dim }">
          {{ entry.text }}
        </span>
      </div>
      <div v-if="streaming" class="terminal__line terminal__line--streaming">
        <span class="terminal__cursor"></span>
        <span class="terminal__text terminal__text--dim">{{ streamingText }}</span>
      </div>
    </div>
    <button
      v-if="!isAtBottom"
      class="terminal__scroll-btn"
      @click="scrollToBottom"
    >
      Resume auto-scroll
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';

export interface TerminalEntry {
  time: string;
  badge?: 'user' | 'assistant' | 'tool' | 'system';
  text: string;
  dim?: boolean;
}

const props = defineProps<{
  title: string;
  entries: TerminalEntry[];
  metadata?: string;
  streaming?: boolean;
  streamingText?: string;
}>();

const bodyRef = ref<HTMLElement | null>(null);
const isAtBottom = ref(true);

function onScroll() {
  if (!bodyRef.value) return;
  const el = bodyRef.value;
  isAtBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
}

function scrollToBottom() {
  if (!bodyRef.value) return;
  bodyRef.value.scrollTop = bodyRef.value.scrollHeight;
  isAtBottom.value = true;
}

watch(() => props.entries.length, () => {
  if (isAtBottom.value) {
    nextTick(scrollToBottom);
  }
});
</script>

<style lang="scss" scoped>
.terminal {
  border-radius: $radius-lg;
  overflow: hidden;
  border: 1px solid var(--color-border-primary);
  display: flex;
  flex-direction: column;
  position: relative;

  &__bar {
    display: flex;
    align-items: center;
    gap: $space-3;
    padding: $space-2 $space-3;
    background: var(--color-bg-terminal-bar);
    border-bottom: 1px solid var(--color-border-primary);
    flex-shrink: 0;
  }

  &__dots {
    display: flex;
    gap: $space-1;
  }

  &__dot {
    width: 10px;
    height: 10px;
    border-radius: $radius-full;

    &--red { background: #ef4444; }
    &--yellow { background: #fbbf24; }
    &--green { background: #4ade80; }
  }

  &__title {
    font-family: 'JetBrains Mono', monospace;
    font-size: $font-xs;
    color: var(--color-text-secondary);
    flex: 1;
  }

  &__metadata {
    font-family: 'JetBrains Mono', monospace;
    font-size: $font-xs;
    color: var(--color-accent-cyan);
  }

  &__body {
    background: var(--color-bg-terminal);
    padding: $space-3;
    flex: 1;
    min-height: 200px;
    max-height: 400px;
    overflow-y: auto;
    @include custom-scrollbar;
  }

  &__empty {
    color: var(--color-text-tertiary);
    font-family: 'JetBrains Mono', monospace;
    font-size: $font-sm;
    text-align: center;
    padding: $space-8;
  }

  &__line {
    display: flex;
    align-items: baseline;
    gap: $space-2;
    padding: 2px 0;
    font-family: 'JetBrains Mono', monospace;
    font-size: $font-sm;
    line-height: 1.6;

    &--streaming {
      opacity: 0.7;
    }
  }

  &__time {
    color: var(--color-text-tertiary);
    flex-shrink: 0;
    font-size: $font-xs;
  }

  &__badge {
    padding: 1px $space-1;
    border-radius: $radius-sm;
    font-size: 10px;
    font-weight: $font-weight-bold;
    letter-spacing: 0.04em;
    flex-shrink: 0;

    &--user {
      color: var(--color-accent-blue);
      background: rgba(96, 165, 250, 0.2);
    }

    &--assistant {
      color: var(--color-accent-purple);
      background: rgba(167, 139, 250, 0.2);
    }

    &--tool {
      color: var(--color-accent-green);
      background: rgba(74, 222, 128, 0.2);
    }

    &--system {
      color: var(--color-text-tertiary);
      background: var(--color-bg-hover);
    }
  }

  &__text {
    color: var(--color-text-primary);
    word-break: break-word;

    &--dim {
      color: var(--color-text-secondary);
    }
  }

  &__cursor {
    display: inline-block;
    width: 2px;
    height: 14px;
    background: var(--color-accent-purple);
    animation: blink 1s infinite;
    flex-shrink: 0;
  }

  &__scroll-btn {
    position: absolute;
    bottom: $space-3;
    left: 50%;
    transform: translateX(-50%);
    padding: $space-1 $space-3;
    border-radius: $radius-full;
    background: var(--color-accent-blue);
    color: var(--color-text-inverse);
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    box-shadow: var(--shadow-md);
    @include transition(opacity);

    &:hover {
      opacity: 0.9;
    }
  }
}

@keyframes blink {
  50% { opacity: 0; }
}
</style>
```

**Step 2: Commit**

```bash
git add apps/web/src/components/TerminalPanel.vue
git commit -m "feat: add TerminalPanel reusable terminal-style display component"
```

---

### Task 11: Create DateRangePicker Component

**Files:**
- Create: `apps/web/src/components/DateRangePicker.vue`

**Step 1: Create the component**

```vue
<template>
  <div class="date-range">
    <button
      v-for="preset in presets"
      :key="preset.label"
      class="date-range__pill"
      :class="{ 'date-range__pill--active': activePreset === preset.label }"
      @click="selectPreset(preset)"
    >
      {{ preset.label }}
    </button>
    <div class="date-range__custom">
      <button class="date-range__pill" :class="{ 'date-range__pill--active': showCustom }" @click="toggleCustom">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1" y="2" width="12" height="11" rx="1" stroke="currentColor" stroke-width="1.3"/>
          <path d="M1 5h12M4 1v2M10 1v2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
        </svg>
      </button>
      <div v-if="showCustom" class="date-range__inputs">
        <input type="date" :value="from" class="date-range__input" @change="(e) => emitCustom((e.target as HTMLInputElement).value, to)" />
        <span class="date-range__separator">&ndash;</span>
        <input type="date" :value="to" class="date-range__input" @change="(e) => emitCustom(from, (e.target as HTMLInputElement).value)" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

interface Preset {
  label: string;
  days: number;
}

const emit = defineEmits<{
  change: [payload: { from: string; to: string }];
}>();

const presets: Preset[] = [
  { label: 'Last 24h', days: 1 },
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
];

const activePreset = ref('30d');
const showCustom = ref(false);
const from = ref('');
const to = ref('');

function selectPreset(preset: Preset) {
  activePreset.value = preset.label;
  showCustom.value = false;
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() - preset.days);
  from.value = start.toISOString().slice(0, 10);
  to.value = now.toISOString().slice(0, 10);
  emit('change', { from: from.value, to: to.value });
}

function toggleCustom() {
  showCustom.value = !showCustom.value;
  if (showCustom.value) activePreset.value = '';
}

function emitCustom(newFrom: string, newTo: string) {
  from.value = newFrom;
  to.value = newTo;
  activePreset.value = '';
  if (newFrom && newTo) {
    emit('change', { from: newFrom, to: newTo });
  }
}
</script>

<style lang="scss" scoped>
.date-range {
  display: flex;
  align-items: center;
  gap: $space-1;

  &__pill {
    padding: $space-1 $space-3;
    border-radius: $radius-full;
    font-size: $font-xs;
    font-weight: $font-weight-medium;
    color: var(--color-text-secondary);
    border: 1px solid var(--color-border-primary);
    background: transparent;
    @include transition(background, color, border-color);
    @include focus-ring;

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    &--active {
      background: rgba(96, 165, 250, 0.15);
      border-color: var(--color-accent-blue);
      color: var(--color-accent-blue);
    }
  }

  &__custom {
    display: flex;
    align-items: center;
    gap: $space-2;
    position: relative;
  }

  &__inputs {
    display: flex;
    align-items: center;
    gap: $space-1;
  }

  &__input {
    padding: $space-1 $space-2;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-sm;
    color: var(--color-text-primary);
    font-size: $font-xs;

    &:focus {
      border-color: var(--color-border-focus);
      outline: none;
    }
  }

  &__separator {
    color: var(--color-text-tertiary);
  }
}
</style>
```

**Step 2: Commit**

```bash
git add apps/web/src/components/DateRangePicker.vue
git commit -m "feat: add DateRangePicker component with preset pills"
```

---

### Task 12: Create TablePagination Component

**Files:**
- Create: `apps/web/src/components/TablePagination.vue`

**Step 1: Create the component**

```vue
<template>
  <div class="table-pagination">
    <span class="table-pagination__info">
      Showing {{ startItem }}&ndash;{{ endItem }} of {{ total.toLocaleString() }}
    </span>

    <div class="table-pagination__per-page">
      <span class="table-pagination__per-page-label">Rows per page</span>
      <select class="table-pagination__select" :value="pageSize" @change="onPageSizeChange">
        <option v-for="size in pageSizes" :key="size" :value="size">{{ size }}</option>
      </select>
    </div>

    <div class="table-pagination__nav">
      <button class="table-pagination__btn" :disabled="page <= 1" @click="emit('update:page', 1)" title="First">
        |&laquo;
      </button>
      <button class="table-pagination__btn" :disabled="page <= 1" @click="emit('update:page', page - 1)" title="Previous">
        &laquo;
      </button>
      <button
        v-for="p in visiblePages"
        :key="p"
        class="table-pagination__btn"
        :class="{ 'table-pagination__btn--active': p === page }"
        @click="emit('update:page', p)"
      >
        {{ p }}
      </button>
      <span v-if="totalPages > 5 && page < totalPages - 2" class="table-pagination__ellipsis">&hellip;</span>
      <button
        v-if="totalPages > 5 && page < totalPages - 2"
        class="table-pagination__btn"
        @click="emit('update:page', totalPages)"
      >
        {{ totalPages }}
      </button>
      <button class="table-pagination__btn" :disabled="page >= totalPages" @click="emit('update:page', page + 1)" title="Next">
        &raquo;
      </button>
      <button class="table-pagination__btn" :disabled="page >= totalPages" @click="emit('update:page', totalPages)" title="Last">
        &raquo;|
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  total: number;
  page: number;
  pageSize: number;
  pageSizes?: number[];
}>();

const emit = defineEmits<{
  'update:page': [page: number];
  'update:pageSize': [size: number];
}>();

const pageSizes = computed(() => props.pageSizes ?? [25, 50, 100]);
const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)));
const startItem = computed(() => (props.page - 1) * props.pageSize + 1);
const endItem = computed(() => Math.min(props.page * props.pageSize, props.total));

const visiblePages = computed(() => {
  const pages: number[] = [];
  const start = Math.max(1, props.page - 2);
  const end = Math.min(totalPages.value, start + 4);
  for (let i = start; i <= end; i++) pages.push(i);
  return pages;
});

function onPageSizeChange(e: Event) {
  const size = Number((e.target as HTMLSelectElement).value);
  emit('update:pageSize', size);
  emit('update:page', 1);
}
</script>

<style lang="scss" scoped>
.table-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: $space-3 $space-4;
  border-top: 1px solid var(--color-border-secondary);
  font-size: $font-xs;
  gap: $space-4;
  flex-wrap: wrap;

  &__info {
    color: var(--color-text-secondary);
    white-space: nowrap;
  }

  &__per-page {
    display: flex;
    align-items: center;
    gap: $space-2;
  }

  &__per-page-label {
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    font-weight: $font-weight-semibold;
    letter-spacing: 0.04em;
  }

  &__select {
    padding: $space-1 $space-2;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-sm;
    color: var(--color-text-primary);
    font-size: $font-xs;

    &:focus {
      border-color: var(--color-border-focus);
      outline: none;
    }
  }

  &__nav {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  &__btn {
    min-width: 28px;
    height: 28px;
    padding: 0 $space-1;
    border-radius: $radius-sm;
    font-size: $font-xs;
    color: var(--color-text-secondary);
    border: 1px solid transparent;
    @include transition(background, color, border-color);

    &:hover:not(:disabled) {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    &:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    &--active {
      background: var(--color-accent-blue);
      color: var(--color-text-inverse);
      border-color: var(--color-accent-blue);
      font-weight: $font-weight-semibold;

      &:hover {
        background: var(--color-accent-blue);
        color: var(--color-text-inverse);
      }
    }
  }

  &__ellipsis {
    color: var(--color-text-tertiary);
    padding: 0 $space-1;
  }
}
</style>
```

**Step 2: Commit**

```bash
git add apps/web/src/components/TablePagination.vue
git commit -m "feat: add TablePagination component with rows-per-page"
```

---

### Task 13: Redesign AgentApprovalModal

**Files:**
- Modify: `apps/web/src/components/agent/AgentApprovalModal.vue`

**Step 1: Replace the entire template (L1-36)**

```vue
<template>
  <Teleport to="body">
    <div v-if="request" class="approval-modal" @click.self="emit('deny', request.requestId)">
      <div class="approval-modal__card" :class="`approval-modal__card--${request.riskLevel}`">
        <div class="approval-modal__accent" :class="`approval-modal__accent--${request.riskLevel}`"></div>

        <div class="approval-modal__header">
          <svg class="approval-modal__warn-icon" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12 9v4M12 17h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" stroke-width="2"/>
          </svg>
          <div>
            <h3 class="approval-modal__title">{{ riskTitle }} Permission</h3>
            <p class="approval-modal__subtitle">Security Approval Required</p>
          </div>
        </div>

        <div class="approval-modal__body">
          <div class="approval-modal__actions-box">
            <p class="approval-modal__actions-label">The agent is requesting to:</p>
            <div class="approval-modal__action-item">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M2 3h10v9H2z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
                <path d="M5 1v4M9 1v4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
              </svg>
              <span><strong>{{ request.toolName }}</strong></span>
            </div>
            <pre class="approval-modal__params"><code>{{ formatInput(request.input) }}</code></pre>
          </div>

          <div v-if="request.riskLevel === 'high'" class="approval-modal__warning-box">
            <span>This action may have irreversible side effects. Review carefully before approving.</span>
          </div>
        </div>

        <div class="approval-modal__footer">
          <div class="approval-modal__buttons">
            <button class="approval-modal__btn approval-modal__btn--deny" @click="emit('deny', request.requestId)">
              Deny
            </button>
            <button class="approval-modal__btn approval-modal__btn--allow" @click="emit('approve', request.requestId)">
              Allow Action
            </button>
          </div>
          <div class="approval-modal__compliance">
            <span>CSI SECURITY PROTOCOL</span>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
```

**Step 2: Update the script to add riskTitle computed**

Add to the script section:

```typescript
const riskTitle = computed(() => {
  switch (props.request?.riskLevel) {
    case 'high': return 'High Risk';
    case 'medium': return 'Medium Risk';
    default: return 'Low Risk';
  }
});
```

**Step 3: Replace the entire style section with the redesigned styles**

```scss
<style lang="scss" scoped>
.approval-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  padding: $space-4;

  &__card {
    @include glass;
    width: 90%;
    max-width: 560px;
    max-height: 80vh;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    @include custom-scrollbar;
  }

  &__accent {
    height: 4px;
    border-radius: $radius-lg $radius-lg 0 0;

    &--high { background: var(--color-accent-red); }
    &--medium { background: var(--color-accent-orange); }
    &--low { background: var(--color-accent-green); }
  }

  &__header {
    display: flex;
    align-items: flex-start;
    gap: $space-3;
    padding: $space-4 $space-4 0;
  }

  &__warn-icon {
    color: var(--color-accent-orange);
    flex-shrink: 0;
    margin-top: 2px;
  }

  &__title {
    font-size: $font-lg;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    margin: 0;
  }

  &__subtitle {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    margin: $space-1 0 0;
  }

  &__body {
    padding: $space-4;
    display: flex;
    flex-direction: column;
    gap: $space-3;
  }

  &__actions-box {
    background: var(--color-bg-tertiary);
    border-radius: $radius-md;
    padding: $space-3;
  }

  &__actions-label {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    margin: 0 0 $space-2;
  }

  &__action-item {
    display: flex;
    align-items: center;
    gap: $space-2;
    font-size: $font-sm;
    color: var(--color-text-primary);
    padding: $space-1 0;
  }

  &__params {
    margin: $space-2 0 0;
    padding: $space-2;
    background: rgba(0, 0, 0, 0.2);
    border-radius: $radius-sm;
    font-family: 'JetBrains Mono', monospace;
    font-size: $font-xs;
    color: var(--color-text-secondary);
    max-height: 200px;
    overflow-y: auto;
    @include custom-scrollbar;
    white-space: pre-wrap;
    word-break: break-all;
  }

  &__warning-box {
    padding: $space-3;
    background: rgba(248, 113, 113, 0.1);
    border: 1px solid rgba(248, 113, 113, 0.2);
    border-radius: $radius-md;
    font-size: $font-sm;
    color: var(--color-accent-red);
  }

  &__footer {
    padding: 0 $space-4 $space-4;
    display: flex;
    flex-direction: column;
    gap: $space-3;
  }

  &__buttons {
    display: flex;
    gap: $space-3;
    justify-content: flex-end;
  }

  &__btn {
    padding: $space-2 $space-5;
    border-radius: $radius-md;
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    min-height: 40px;
    @include transition(background, border-color);
    @include focus-ring;

    &--deny {
      background: transparent;
      border: 1px solid var(--color-border-secondary);
      color: var(--color-text-secondary);

      &:hover {
        background: var(--color-bg-hover);
        color: var(--color-text-primary);
      }
    }

    &--allow {
      background: var(--color-accent-purple);
      color: #000;
      border: 1px solid transparent;

      &:hover { opacity: 0.9; }
    }
  }

  &__compliance {
    text-align: center;
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
}
</style>
```

**Step 4: Verify build**

Run: `cd apps/web && pnpm run build`
Expected: SUCCESS

**Step 5: Commit**

```bash
git add apps/web/src/components/agent/AgentApprovalModal.vue
git commit -m "feat: redesign AgentApprovalModal with accent bar, action list, and compliance footer"
```

---

### Task 14: Redesign AgentSetup with Icon Cards

**Files:**
- Modify: `apps/web/src/components/agent/AgentSetup.vue`

**Step 1: Replace the permission mode radio section in the template**

Find the radio group section (the `__radios` div) and replace with:

```html
      <div class="agent-setup__field">
        <label class="agent-setup__label">Permission Mode</label>
        <div class="agent-setup__mode-cards">
          <button
            type="button"
            class="agent-setup__mode-card"
            :class="{ 'agent-setup__mode-card--active': permissionMode === 'default' }"
            @click="permissionMode = 'default'"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <rect x="3" y="8" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.5"/>
              <path d="M6 8V5a4 4 0 018 0v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <span>Restricted</span>
          </button>
          <button
            type="button"
            class="agent-setup__mode-card"
            :class="{ 'agent-setup__mode-card--active': permissionMode === 'acceptEdits' }"
            @click="permissionMode = 'acceptEdits'"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M15 7l-8.5 8.5L3 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="14" cy="6" r="4" stroke="currentColor" stroke-width="1.5"/>
            </svg>
            <span>Manual</span>
          </button>
          <button
            type="button"
            class="agent-setup__mode-card"
            :class="{ 'agent-setup__mode-card--active': permissionMode === 'plan' }"
            @click="permissionMode = 'plan'"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 2v4M10 14v4M2 10h4M14 10h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              <circle cx="10" cy="10" r="3" stroke="currentColor" stroke-width="1.5"/>
            </svg>
            <span>Auto</span>
          </button>
        </div>
      </div>
```

**Step 2: Update the Prompt label to "System Prompt"**

Change the prompt textarea label from "Prompt" to "System Prompt".

**Step 3: Update the Start button to be full-width and large**

Replace the buttons section:

```html
      <button
        type="button"
        class="agent-setup__start-btn"
        :disabled="!canStart"
        @click="handleStart"
      >
        &#9654; START SESSION
      </button>
```

**Step 4: Add the new styles**

Add/replace in the style section:

```scss
  &__mode-cards {
    display: flex;
    gap: $space-2;
  }

  &__mode-card {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: $space-2;
    padding: $space-3;
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-lg;
    background: transparent;
    color: var(--color-text-secondary);
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    cursor: pointer;
    @include transition(background, border-color, color);
    @include focus-ring;

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    &--active {
      border-color: var(--color-accent-purple);
      background: rgba(167, 139, 250, 0.1);
      color: var(--color-accent-purple);
    }
  }

  &__start-btn {
    width: 100%;
    padding: $space-3;
    min-height: 48px;
    border-radius: $radius-lg;
    background: var(--color-accent-purple);
    color: #000;
    font-size: $font-md;
    font-weight: $font-weight-bold;
    letter-spacing: 0.03em;
    @include transition(opacity);
    @include focus-ring;

    &:hover:not(:disabled) { opacity: 0.9; }
    &:disabled { opacity: 0.4; cursor: not-allowed; }
  }
```

**Step 5: Verify build**

Run: `cd apps/web && pnpm run build`
Expected: SUCCESS

**Step 6: Commit**

```bash
git add apps/web/src/components/agent/AgentSetup.vue
git commit -m "feat: redesign AgentSetup with permission mode icon cards and large start button"
```

---

## Phase 4: Per-Page Updates

### Task 15: Update Sessions Page — Filters with DateRangePicker

**Files:**
- Modify: `apps/web/src/components/sessions/SessionFilters.vue`

**Step 1: Replace date inputs with DateRangePicker**

In the template, replace the `dateFrom` and `dateTo` input fields with:

```html
        <DateRangePicker @change="onDateRangeChange" />
```

**Step 2: Import DateRangePicker and handle the event**

```typescript
import DateRangePicker from '../DateRangePicker.vue';

function onDateRangeChange(range: { from: string; to: string }) {
  dateFrom.value = range.from;
  dateTo.value = range.to;
  emitFilters();
}
```

**Step 3: Verify build + commit**

```bash
git add apps/web/src/components/sessions/SessionFilters.vue
git commit -m "feat: replace date inputs with DateRangePicker in SessionFilters"
```

---

### Task 16: Update Sessions Table — Badges, Duration Bar, Pagination

**Files:**
- Modify: `apps/web/src/components/sessions/SessionTable.vue`

**Step 1: Import StatusBadge and TablePagination**

```typescript
import StatusBadge from '../StatusBadge.vue';
import TablePagination from '../TablePagination.vue';
```

**Step 2: Update the Date column cell formatter**

In the `allColumns` array, update the `createdAt` column cell to render two-line format:

```typescript
{
  id: 'createdAt',
  header: 'Date',
  size: 140,
  cell: (row: SessionRow) => {
    const d = new Date(row.createdAt);
    const relative = getRelativeTime(d);
    const absolute = d.toLocaleDateString();
    return `<div><div style="font-weight:600">${relative}</div><div style="font-size:0.75rem;color:var(--color-text-tertiary)">${absolute}</div></div>`;
  },
},
```

Add a helper function:

```typescript
function getRelativeTime(date: Date): string {
  const now = Date.now();
  const diff = now - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} mins ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
```

**Step 3: Add a project badge column formatter**

Update the `projectPath` column cell to render a colored badge:

```typescript
{
  id: 'projectPath',
  header: 'Project / Branch',
  size: 180,
  cell: (row: SessionRow) => {
    const name = row.projectPath?.split('/').pop() ?? 'Unknown';
    const abbr = name.slice(0, 2).toUpperCase();
    const hash = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const colors = ['#60a5fa', '#a78bfa', '#4ade80', '#fb923c', '#f87171', '#22d3ee'];
    const bg = colors[hash % colors.length];
    const branch = row.gitBranch ?? '';
    return `<span style="display:inline-flex;align-items:center;gap:6px"><span style="background:${bg}33;color:${bg};padding:2px 6px;border-radius:4px;font-size:11px;font-weight:600">${abbr}</span>${branch}</span>`;
  },
},
```

**Step 4: Replace the pagination section in the template**

Replace the existing `__pagination` div with:

```html
    <TablePagination
      :total="totalRows"
      :page="page"
      :page-size="pageSize"
      @update:page="onPageChange"
      @update:page-size="onPageSizeChange"
    />
```

Add `pageSize` ref and `onPageSizeChange` handler:

```typescript
const pageSize = ref(50);

function onPageSizeChange(size: number) {
  pageSize.value = size;
  emit('page-change', 1);
}
```

**Step 5: Verify build + commit**

```bash
git add apps/web/src/components/sessions/SessionTable.vue
git commit -m "feat: enhance SessionTable with project badges, relative dates, and TablePagination"
```

---

### Task 17: Update Live Monitor — Terminal Feed + 2-Column Layout

**Files:**
- Modify: `apps/web/src/pages/LiveMonitorPage.vue`
- Modify: `apps/web/src/components/live/LiveMessageFeed.vue`

**Step 1: Update LiveMonitorPage template for 2-column layout**

Replace the `__panels` section with:

```html
    <div class="live-monitor__panels">
      <div class="live-monitor__left">
        <SessionPicker
          v-if="liveStore.activeSessions.length > 1"
          :sessions="liveStore.activeSessions"
          :selected-id="selectedSession"
          @select="selectedSession = $event"
        />
        <TaskProgress :tasks="tasks" />
      </div>
      <div class="live-monitor__right">
        <TerminalPanel
          :title="terminalTitle"
          :entries="terminalEntries"
          :metadata="latencyText"
        />
      </div>
    </div>
```

**Step 2: Import TerminalPanel and add computed properties**

```typescript
import TerminalPanel, { type TerminalEntry } from '../components/TerminalPanel.vue';

const terminalTitle = computed(() => {
  const session = selectedSession.value || 'SESSION';
  return `${session.slice(0, 12)}_TERMINAL.log`;
});

const latencyText = computed(() => {
  // Placeholder; real latency would come from SSE stats
  return '';
});

const terminalEntries = computed((): TerminalEntry[] => {
  return feedMessages.value.map(msg => ({
    time: new Date(msg.timestamp).toLocaleTimeString('en-US', { hour12: false }),
    badge: msg.type === 'human' ? 'user' as const
      : msg.type === 'assistant' ? 'assistant' as const
      : msg.type === 'tool_use' || msg.type === 'tool_result' ? 'tool' as const
      : 'system' as const,
    text: msg.preview,
  }));
});
```

**Step 3: Update the CSS for 2-column layout**

Replace the `__panels` grid style:

```scss
  &__panels {
    display: grid;
    grid-template-columns: 320px 1fr;
    gap: $space-4;
    flex: 1;
    min-height: 0;

    @include tablet {
      grid-template-columns: 1fr;
    }
  }

  &__left {
    display: flex;
    flex-direction: column;
    gap: $space-3;
    min-height: 0;
  }

  &__right {
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
```

**Step 4: Verify build + commit**

```bash
git add apps/web/src/pages/LiveMonitorPage.vue apps/web/src/components/live/LiveMessageFeed.vue
git commit -m "feat: update Live Monitor with terminal feed and 2-column layout"
```

---

### Task 18: Update Costs Page — Time Range Toggle + Section Dividers

**Files:**
- Modify: `apps/web/src/pages/CostsPage.vue`

**Step 1: Add time range toggle to header**

Add after the `h1` heading:

```html
    <div class="costs-page__header">
      <h1 class="costs-page__heading">Costs & Analytics</h1>
      <div class="costs-page__time-toggle">
        <button
          v-for="range in ['7D', '30D', '90D']"
          :key="range"
          class="costs-page__time-pill"
          :class="{ 'costs-page__time-pill--active': activeRange === range }"
          @click="activeRange = range"
        >
          {{ range }}
        </button>
      </div>
    </div>
```

Add ref: `const activeRange = ref('30D');`

**Step 2: Add section divider before "Cache Efficiency"**

Replace the `h2` heading with:

```html
    <div class="costs-page__divider">
      <span>Cache Efficiency</span>
    </div>
```

**Step 3: Add styles for time toggle and divider**

```scss
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__time-toggle {
    display: flex;
    gap: 2px;
    background: var(--color-bg-tertiary);
    border-radius: $radius-full;
    padding: 2px;
  }

  &__time-pill {
    padding: $space-1 $space-3;
    border-radius: $radius-full;
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    color: var(--color-text-secondary);
    @include transition(background, color);

    &--active {
      background: var(--color-accent-blue);
      color: var(--color-text-inverse);
    }

    &:hover:not(&--active) {
      color: var(--color-text-primary);
    }
  }

  &__divider {
    display: flex;
    align-items: center;
    gap: $space-3;
    color: var(--color-text-tertiary);
    font-size: $font-sm;
    font-weight: $font-weight-semibold;

    &::before,
    &::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--color-border-secondary);
    }
  }
```

**Step 4: Verify build + commit**

```bash
git add apps/web/src/pages/CostsPage.vue
git commit -m "feat: add time range toggle and section dividers to Costs page"
```

---

### Task 19: Update Tools Page — Search, Error Bars, Trend Arrows

**Files:**
- Modify: `apps/web/src/components/tools/ToolFrequencyTable.vue`
- Modify: `apps/web/src/pages/ToolsPage.vue`

**Step 1: Add search to ToolFrequencyTable**

Add to the template header:

```html
    <div class="tool-table__header">
      <h3 class="tool-table__title">Tool Frequency Details</h3>
      <div class="tool-table__search">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="6" cy="6" r="5" stroke="currentColor" stroke-width="1.5"/>
          <path d="M10 10l3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <input v-model="searchQuery" type="text" placeholder="Search tools..." class="tool-table__search-input" />
      </div>
    </div>
```

Add ref and filter the data:

```typescript
const searchQuery = ref('');

const filteredData = computed(() => {
  const q = searchQuery.value.toLowerCase();
  return sortedData.value.filter(t => cleanName(t.toolName).toLowerCase().includes(q));
});
```

Use `filteredData` instead of `sortedData` in the template's `v-for`.

**Step 2: Add inline error % bar to the Error % column**

In the table body, for the error rate cell:

```html
        <td class="tool-table__td tool-table__td--num">
          <div class="tool-table__error-bar-wrap">
            <div class="tool-table__error-bar" :style="{ width: (row.errorRate * 100).toFixed(1) + '%' }"></div>
            <span>{{ (row.errorRate * 100).toFixed(1) }}%</span>
          </div>
        </td>
```

Styles:

```scss
  &__error-bar-wrap {
    display: flex;
    align-items: center;
    gap: $space-2;
  }

  &__error-bar {
    height: 6px;
    background: var(--color-accent-orange);
    border-radius: $radius-full;
    min-width: 2px;
    max-width: 80px;
  }
```

**Step 3: Add subtitle to ToolsPage**

Under the `h1`:

```html
      <p class="tools-page__subtitle">Detailed metrics for tool invocations and subagent performance.</p>
```

**Step 4: Verify build + commit**

```bash
git add apps/web/src/components/tools/ToolFrequencyTable.vue apps/web/src/pages/ToolsPage.vue
git commit -m "feat: add search, error % bars, and subtitle to Tools page"
```

---

### Task 20: Redesign Insights Page — KPIs, Two-Panel Cards, Export

**Files:**
- Modify: `apps/web/src/pages/InsightsPage.vue`
- Modify: `apps/web/src/components/InsightGroupCard.vue`

**Step 1: Add KPI cards to InsightsPage**

After the heading, before controls:

```html
    <div class="insights-page__kpis">
      <div class="insights-page__kpi insights-page__kpi--critical">
        <span class="insights-page__kpi-value">{{ criticalCount }}</span>
        <span class="insights-page__kpi-label">Critical</span>
      </div>
      <div class="insights-page__kpi insights-page__kpi--warning">
        <span class="insights-page__kpi-value">{{ warningCount }}</span>
        <span class="insights-page__kpi-label">Warnings</span>
      </div>
      <div class="insights-page__kpi">
        <span class="insights-page__kpi-value">{{ activeRules }}</span>
        <span class="insights-page__kpi-label">Active Rules</span>
      </div>
      <div class="insights-page__kpi">
        <span class="insights-page__kpi-value">{{ totalEvents }}</span>
        <span class="insights-page__kpi-label">Total Events</span>
      </div>
    </div>
```

Add computed properties:

```typescript
const criticalCount = computed(() => groups.value.filter(g => g.severity === 'critical').length);
const warningCount = computed(() => groups.value.filter(g => g.severity === 'warning').length);
const activeRules = computed(() => groups.value.length);
const totalEvents = computed(() => groups.value.reduce((sum, g) => sum + g.sessions.length, 0));
```

**Step 2: Add "Export Report" button to the header**

```html
    <div class="insights-page__header">
      <h1 class="insights-page__heading">Insights & Diagnostics</h1>
      <button class="insights-page__export-btn">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M7 2v8M4 7l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M2 11v1h10v-1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        Export Report
      </button>
    </div>
```

**Step 3: Replace filter selects with colored pill toggles**

```html
    <div class="insights-page__filters">
      <button
        v-for="sev in ['all', 'critical', 'warning', 'info']"
        :key="sev"
        class="insights-page__filter-pill"
        :class="[
          `insights-page__filter-pill--${sev}`,
          { 'insights-page__filter-pill--active': severityFilter === sev || (sev === 'all' && !severityFilter) }
        ]"
        @click="severityFilter = sev === 'all' ? '' : sev"
      >
        {{ sev === 'all' ? 'All Severities' : sev.charAt(0).toUpperCase() + sev.slice(1) }}
      </button>
      <div class="insights-page__search">
        <input v-model="searchFilter" type="text" placeholder="Search rules or sessions..." class="insights-page__search-input" />
      </div>
    </div>
```

**Step 4: Update InsightGroupCard for two-panel expanded layout**

In the expanded section of `InsightGroupCard.vue`, replace the sessions table with a two-panel grid:

```html
    <div v-if="expanded" class="insight-group__details">
      <div class="insight-group__recommendation-panel">
        <div class="insight-group__recommendation">
          <span class="insight-group__recommendation-label">Recommendation</span>
          <p class="insight-group__recommendation-text">{{ group.recommendation }}</p>
        </div>
      </div>
      <div class="insight-group__sessions-panel">
        <h4 class="insight-group__sessions-heading">AFFECTED SESSIONS</h4>
        <table class="insight-group__table">
          <thead>
            <tr>
              <th>Session ID</th>
              <th>Detail</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in displayed" :key="s.sessionId">
              <td class="insight-group__session-id">{{ s.sessionId.slice(0, 12) }}...</td>
              <td>{{ formatMetric(s) }}</td>
              <td>
                <router-link :to="`/sessions/${s.sessionId}`" class="insight-group__debug-link">
                  DEBUG LOGS
                </router-link>
              </td>
            </tr>
          </tbody>
        </table>
        <button v-if="group.sessions.length > INITIAL_SHOW" class="insight-group__show-more" @click="showAll = !showAll">
          {{ showAll ? 'Show less' : `View all ${group.sessions.length} sessions` }}
        </button>
      </div>
    </div>
```

**Step 5: Add styles for two-panel layout**

```scss
  &__details {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: $space-4;
    padding: $space-3 $space-4;
    border-top: 1px solid var(--color-border-secondary);

    @include mobile {
      grid-template-columns: 1fr;
    }
  }

  &__sessions-heading {
    font-size: $font-xs;
    font-weight: $font-weight-bold;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin: 0 0 $space-2;
  }

  &__debug-link {
    font-size: $font-xs;
    color: var(--color-accent-blue);
    font-weight: $font-weight-semibold;
    text-decoration: none;
    text-transform: uppercase;
    letter-spacing: 0.04em;

    &:hover { text-decoration: underline; }
  }
```

**Step 6: Verify build + commit**

```bash
git add apps/web/src/pages/InsightsPage.vue apps/web/src/components/InsightGroupCard.vue
git commit -m "feat: redesign Insights page with KPIs, filter pills, export button, and two-panel cards"
```

---

### Task 21: Final Build Verification

**Step 1: Full build check**

Run: `cd /Users/tomyahav/claude-session-intelligence/apps/web && pnpm run build`
Expected: SUCCESS with zero errors

**Step 2: Visual verification**

Start the dev server: `cd apps/web && pnpm dev`
Check each page manually:
- [ ] Header shows on all pages with dynamic title
- [ ] Footer shows version and status
- [ ] Sidebar has section labels (ANALYTICS, SYSTEM)
- [ ] KPI cards have icons and styled properly
- [ ] Sessions page has DateRangePicker + enhanced table
- [ ] Live Monitor has 2-column layout with terminal panel
- [ ] Agent Setup has icon cards for permission mode
- [ ] Approval modal has accent bar and redesigned layout
- [ ] Costs page has time range toggle and section dividers
- [ ] Tools page has search and error % bars
- [ ] Insights page has KPIs, filter pills, and two-panel cards
- [ ] All 3 themes work (dark, light, high-contrast)

**Step 3: Commit verification pass**

```bash
git status
```

Expected: clean working tree, all changes committed.

---

## Summary

| Phase | Tasks | New Files | Modified Files | Est. Commits |
|-------|-------|-----------|----------------|--------------|
| 1: Design System | 1-2 | 0 | 2 | 2 |
| 2: App Shell | 3-8 | 2 | 4 | 6 |
| 3: Shared Components | 9-14 | 4 | 2 | 6 |
| 4: Per-Page Updates | 15-21 | 0 | 8 | 7 |
| **Total** | **21** | **6** | **16** | **21** |
