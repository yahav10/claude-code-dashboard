<template>
  <div class="insights-page">
    <div class="insights-page__header">
      <h1 class="insights-page__heading">Insights & Diagnostics</h1>
      <button class="insights-page__export-btn" @click="exportReport">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M7 2v8M4 7l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M2 11v1h10v-1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        Export Report
      </button>
    </div>

    <div class="insights-page__kpis">
      <div class="insights-page__kpi insights-page__kpi--critical">
        <span class="insights-page__kpi-label">CRITICAL</span>
        <span class="insights-page__kpi-value">{{ criticalCount }}</span>
        <span class="insights-page__kpi-desc">High severity issues</span>
      </div>
      <div class="insights-page__kpi insights-page__kpi--warning">
        <span class="insights-page__kpi-label">WARNINGS</span>
        <span class="insights-page__kpi-value">{{ warningCount }}</span>
        <span class="insights-page__kpi-desc">Moderate severity alerts</span>
      </div>
      <div class="insights-page__kpi">
        <span class="insights-page__kpi-label">ACTIVE RULES</span>
        <span class="insights-page__kpi-value">{{ groups.length }}</span>
        <span class="insights-page__kpi-desc">Currently monitoring</span>
      </div>
      <div class="insights-page__kpi">
        <span class="insights-page__kpi-label">TOTAL EVENTS</span>
        <span class="insights-page__kpi-value">{{ filtered.length }}</span>
        <span class="insights-page__kpi-desc">Total session events</span>
      </div>
    </div>

    <div class="insights-page__filters">
      <button
        v-for="sev in ['all', 'critical', 'warning', 'info']"
        :key="sev"
        class="insights-page__filter-pill"
        :class="[
          `insights-page__filter-pill--${sev}`,
          { 'insights-page__filter-pill--active': (sev === 'all' && !insightsStore.filterSeverity) || insightsStore.filterSeverity === sev }
        ]"
        @click="insightsStore.filterSeverity = sev === 'all' ? null : sev"
      >
        {{ sev === 'all' ? 'All Severities' : sev.charAt(0).toUpperCase() + sev.slice(1) }}
      </button>
      <div class="insights-page__search">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          v-model="searchQuery"
          type="text"
          class="insights-page__search-input"
          placeholder="Search rules or sessions..."
        />
      </div>
    </div>

    <div v-if="loading" class="insights-page__loading">
      <div class="skeleton" style="height: 120px"></div>
      <div class="skeleton" style="height: 120px"></div>
      <div class="skeleton" style="height: 120px"></div>
    </div>

    <template v-else-if="groups.length > 0">
      <div class="insights-page__list">
        <InsightGroupCard
          v-for="group in groups"
          :key="group.rule"
          :group="group"
        />
      </div>
    </template>

    <div v-else-if="error" class="insights-page__error">
      <p>Failed to load insights: {{ error }}</p>
      <button @click="insightsStore.fetch()">Retry</button>
    </div>

    <div v-else class="insights-page__empty">
      <p>No insights match the current filters.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useInsightsStore } from '../stores/insights';
import InsightGroupCard from '../components/InsightGroupCard.vue';

const insightsStore = useInsightsStore();
const { insights, filtered, criticalCount, warningCount, loading, error } = storeToRefs(insightsStore);
const searchQuery = ref('');

const categories = computed(() => {
  const cats = new Set(insights.value.map((i) => i.category));
  return [...cats].sort();
});

const groups = computed(() => {
  const map = new Map<string, {
    rule: string;
    title: string;
    severity: 'info' | 'warning' | 'critical';
    category: string;
    recommendation: string;
    insights: typeof filtered.value;
  }>();

  for (const insight of filtered.value) {
    let group = map.get(insight.rule);
    if (!group) {
      group = {
        rule: insight.rule,
        title: insight.title,
        severity: insight.severity,
        category: insight.category,
        recommendation: insight.recommendation,
        insights: [],
      };
      map.set(insight.rule, group);
    }
    group.insights.push(insight);
  }

  const severityOrder: Record<string, number> = { critical: 0, warning: 1, info: 2 };
  let result = [...map.values()].sort((a, b) => {
    const sev = (severityOrder[a.severity] ?? 2) - (severityOrder[b.severity] ?? 2);
    if (sev !== 0) return sev;
    return b.insights.length - a.insights.length;
  });

  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase();
    result = result.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.rule.toLowerCase().includes(q) ||
        g.recommendation.toLowerCase().includes(q),
    );
  }

  return result;
});

function exportReport() {
  const report = groups.value.map((g) => ({
    rule: g.rule,
    severity: g.severity,
    category: g.category,
    title: g.title,
    recommendation: g.recommendation,
    sessionCount: g.insights.length,
    sessions: g.insights.map((i) => ({
      sessionId: i.sessionId,
      description: i.description,
      data: i.data,
    })),
  }));
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `csi-insights-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

onMounted(() => {
  insightsStore.fetch();
});
</script>

<style lang="scss" scoped>
.insights-page {
  display: flex;
  flex-direction: column;
  gap: $space-4;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__heading {
    font-size: $font-2xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
  }

  &__export-btn {
    display: inline-flex;
    align-items: center;
    gap: $space-2;
    padding: $space-2 $space-4;
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    background: transparent;
    color: var(--color-text-secondary);
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    @include transition(background, color);
    @include focus-ring;

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }
  }

  &__kpis {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: $space-3;

    @include mobile {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  &__kpi {
    @include card;
    padding: $space-3 $space-4;
    display: flex;
    flex-direction: column;
    gap: $space-1;

    &--critical {
      border-left: 3px solid var(--color-accent-red);
    }

    &--warning {
      border-left: 3px solid var(--color-accent-orange);
    }
  }

  &__kpi-value {
    font-size: $font-xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
  }

  &__kpi-label {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    font-weight: $font-weight-semibold;
  }

  &__kpi-desc {
    font-size: 10px;
    color: var(--color-text-tertiary);
    margin-top: $space-1;
  }

  &__filters {
    display: flex;
    gap: $space-2;
    flex-wrap: wrap;
    align-items: center;
  }

  &__search {
    display: flex;
    align-items: center;
    gap: $space-1;
    padding: $space-1 $space-3;
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-full;
    color: var(--color-text-tertiary);
    margin-left: auto;
    @include transition(border-color);

    &:focus-within {
      border-color: var(--color-accent-blue);
    }
  }

  &__search-input {
    border: none;
    background: none;
    outline: none;
    color: var(--color-text-primary);
    font-size: $font-xs;
    width: 160px;

    &::placeholder {
      color: var(--color-text-tertiary);
    }
  }

  &__filter-pill {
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
      border-color: var(--color-accent-blue);
      color: var(--color-accent-blue);
      background: rgba(96, 165, 250, 0.15);
    }

    &--critical#{&}--active {
      border-color: var(--color-accent-red);
      color: var(--color-accent-red);
      background: rgba(248, 113, 113, 0.15);
    }

    &--warning#{&}--active {
      border-color: var(--color-accent-orange);
      color: var(--color-accent-orange);
      background: rgba(251, 146, 60, 0.15);
    }

    &--info#{&}--active {
      border-color: var(--color-accent-blue);
      color: var(--color-accent-blue);
      background: rgba(96, 165, 250, 0.15);
    }
  }

  &__loading {
    display: flex;
    flex-direction: column;
    gap: $space-4;
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: $space-3;
  }

  &__error {
    @include card;
    padding: $space-8;
    text-align: center;
    color: var(--color-error);

    button {
      margin-top: $space-4;
      padding: $space-2 $space-6;
      background: var(--color-accent-blue);
      color: var(--color-text-inverse);
      border-radius: $radius-md;
    }
  }

  &__empty {
    @include card;
    padding: $space-8;
    text-align: center;
    color: var(--color-text-secondary);
  }
}
</style>
