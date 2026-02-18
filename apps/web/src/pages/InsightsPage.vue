<template>
  <div class="insights-page">
    <h1 class="insights-page__heading">Insights</h1>

    <div class="insights-page__controls">
      <div class="insights-page__filter">
        <label class="insights-page__filter-label" for="severity-filter">Severity</label>
        <select
          id="severity-filter"
          v-model="insightsStore.filterSeverity"
          class="insights-page__select"
        >
          <option :value="null">All</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
        </select>
      </div>

      <div class="insights-page__filter">
        <label class="insights-page__filter-label" for="category-filter">Category</label>
        <select
          id="category-filter"
          v-model="insightsStore.filterCategory"
          class="insights-page__select"
        >
          <option :value="null">All</option>
          <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
        </select>
      </div>
    </div>

    <div class="insights-page__summary">
      <span class="insights-page__badge insights-page__badge--critical">
        {{ criticalCount }} critical
      </span>
      <span class="insights-page__badge insights-page__badge--warning">
        {{ warningCount }} warnings
      </span>
    </div>

    <div v-if="loading" class="insights-page__loading">
      <div class="skeleton" style="height: 120px"></div>
      <div class="skeleton" style="height: 120px"></div>
      <div class="skeleton" style="height: 120px"></div>
    </div>

    <template v-else-if="filtered.length > 0">
      <div class="insights-page__list">
        <InsightCard
          v-for="insight in filtered"
          :key="insight.id"
          :insight="insight"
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
import { onMounted, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useInsightsStore } from '../stores/insights';
import InsightCard from '../components/InsightCard.vue';

const insightsStore = useInsightsStore();
const { insights, filtered, criticalCount, warningCount, loading, error } = storeToRefs(insightsStore);

const categories = computed(() => {
  const cats = new Set(insights.value.map((i) => i.category));
  return [...cats].sort();
});

onMounted(() => {
  insightsStore.fetch();
});
</script>

<style lang="scss" scoped>
.insights-page {
  display: flex;
  flex-direction: column;
  gap: $space-4;

  &__heading {
    font-size: $font-2xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
  }

  &__controls {
    display: flex;
    gap: $space-4;
    flex-wrap: wrap;
  }

  &__filter {
    display: flex;
    flex-direction: column;
    gap: $space-1;
  }

  &__filter-label {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-weight: $font-weight-medium;
  }

  &__select {
    padding: $space-2 $space-3;
    background: var(--color-bg-elevated);
    color: var(--color-text-primary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    font-size: $font-sm;
    min-width: 140px;

    &:focus {
      outline: 2px solid var(--color-border-focus);
      outline-offset: 2px;
    }
  }

  &__summary {
    display: flex;
    gap: $space-3;
    align-items: center;
  }

  &__badge {
    display: inline-block;
    padding: 2px $space-3;
    border-radius: $radius-full;
    font-size: $font-xs;
    font-weight: $font-weight-semibold;

    &--critical {
      background: rgba(239, 68, 68, 0.15);
      color: var(--color-error);
    }

    &--warning {
      background: rgba(234, 179, 8, 0.15);
      color: var(--color-warning);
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
