<template>
  <div class="costs-page">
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

    <div v-if="loading" class="costs-page__loading">
      <div class="skeleton" style="height: 100px"></div>
      <div class="skeleton" style="height: 240px"></div>
      <div class="skeleton" style="height: 240px"></div>
      <div class="skeleton" style="height: 240px"></div>
    </div>

    <template v-else-if="data">
      <CostOverview
        :total-cost="data.totalCostUsd"
        :by-day="data.byDay"
      />

      <div class="costs-page__grid">
        <CostByModel :data="data.byModel" />
        <CostByDay :data="data.byDay" />
      </div>

      <CostForecast :by-day="data.byDay" :forecast30d="data.forecast30d" />

      <!-- Cache Efficiency Section -->
      <template v-if="cacheData">
        <div class="costs-page__divider">
          <span>Cache Efficiency</span>
        </div>

        <CacheEfficiencyKpis
          :cache-hit-rate="cacheData.cacheHitRate"
          :total-cache-read-tokens="cacheData.totalCacheReadTokens"
          :total-cache-creation-tokens="cacheData.totalCacheCreationTokens"
          :total-input-tokens="cacheData.totalInputTokens"
          :estimated-savings-usd="cacheData.estimatedSavingsUsd"
        />

        <div class="costs-page__grid">
          <CacheByDayChart :data="cacheData.byDay" />
          <CacheByModelChart :data="cacheData.byModel" />
        </div>

        <CacheSavingsBreakdown
          :total-cost-usd="data.totalCostUsd"
          :estimated-savings-usd="cacheData.estimatedSavingsUsd"
          :total-cache-read-tokens="cacheData.totalCacheReadTokens"
          :total-cache-creation-tokens="cacheData.totalCacheCreationTokens"
          :total-input-tokens="cacheData.totalInputTokens"
        />

        <CacheRecommendation
          :cache-hit-rate="cacheData.cacheHitRate"
          :by-model="cacheData.byModel"
        />

        <!-- Token Insights Section -->
        <div class="costs-page__divider">
          <span>Token Insights</span>
        </div>

        <TokenFlowChart
          :by-model="cacheData.byModel"
          :total-input-tokens="cacheData.totalInputTokens"
          :total-output-tokens="totalOutputTokens"
        />
      </template>

      <TopSessionsByCost />
    </template>

    <div v-else-if="error" class="costs-page__error">
      <p>Failed to load cost data: {{ error }}</p>
      <button @click="costsStore.fetch()">Retry</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useCostsStore } from '../stores/costs';
import { useCacheStore } from '../stores/cache';
import CostOverview from '../components/costs/CostOverview.vue';
import CostByModel from '../components/costs/CostByModel.vue';
import CostByDay from '../components/costs/CostByDay.vue';
import CostForecast from '../components/costs/CostForecast.vue';
import CacheEfficiencyKpis from '../components/costs/CacheEfficiencyKpis.vue';
import CacheByDayChart from '../components/costs/CacheByDayChart.vue';
import CacheByModelChart from '../components/costs/CacheByModelChart.vue';
import CacheSavingsBreakdown from '../components/costs/CacheSavingsBreakdown.vue';
import CacheRecommendation from '../components/costs/CacheRecommendation.vue';
import TokenFlowChart from '../components/costs/TokenFlowChart.vue';
import TopSessionsByCost from '../components/costs/TopSessionsByCost.vue';

const costsStore = useCostsStore();
const cacheStore = useCacheStore();
const { data: rawData, loading, error } = storeToRefs(costsStore);
const { data: cacheData } = storeToRefs(cacheStore);
const activeRange = ref('30D');

const rangeDays: Record<string, number> = { '7D': 7, '30D': 30, '90D': 90 };

function filterByDays<T extends { date: string }>(items: T[], days: number): T[] {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = cutoff.toISOString().slice(0, 10);
  return items.filter((d) => d.date >= cutoffStr);
}

const data = computed(() => {
  if (!rawData.value) return null;
  const days = rangeDays[activeRange.value] ?? 30;
  const filteredByDay = filterByDays(rawData.value.byDay, days);
  const filteredTotal = filteredByDay.reduce((sum, d) => sum + d.costUsd, 0);
  return {
    ...rawData.value,
    totalCostUsd: filteredTotal,
    byDay: filteredByDay,
  };
});

// Estimate total output tokens from cost data model breakdown
const totalOutputTokens = computed(() => {
  if (!cacheData.value) return 0;
  // Output tokens aren't tracked in cache data; use a rough estimate
  // based on the input-to-output ratio typical in Claude conversations (~1:3)
  return Math.round(cacheData.value.totalInputTokens * 0.3);
});

onMounted(() => {
  costsStore.fetch();
  cacheStore.fetch();
});
</script>

<style lang="scss" scoped>
.costs-page {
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
    margin-top: $space-4;

    &::before,
    &::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--color-border-secondary);
    }
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: $space-4;

    @include mobile {
      grid-template-columns: 1fr;
    }
  }

  &__loading {
    display: flex;
    flex-direction: column;
    gap: $space-4;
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
}
</style>
