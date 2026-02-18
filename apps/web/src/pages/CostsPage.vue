<template>
  <div class="costs-page">
    <h1 class="costs-page__heading">Costs</h1>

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
    </template>

    <div v-else-if="error" class="costs-page__error">
      <p>Failed to load cost data: {{ error }}</p>
      <button @click="costsStore.fetch()">Retry</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useCostsStore } from '../stores/costs';
import CostOverview from '../components/costs/CostOverview.vue';
import CostByModel from '../components/costs/CostByModel.vue';
import CostByDay from '../components/costs/CostByDay.vue';
import CostForecast from '../components/costs/CostForecast.vue';

const costsStore = useCostsStore();
const { data, loading, error } = storeToRefs(costsStore);

onMounted(() => {
  costsStore.fetch();
});
</script>

<style lang="scss" scoped>
.costs-page {
  display: flex;
  flex-direction: column;
  gap: $space-4;

  &__heading {
    font-size: $font-2xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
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
