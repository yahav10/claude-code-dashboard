<template>
  <div class="cost-overview">
    <div class="cost-overview__kpi">
      <div class="cost-overview__label">
        Total Cost
        <InfoTooltip text="Total API cost for all Claude sessions in the selected time period. Includes both input tokens (what you send) and output tokens (Claude's responses)." />
      </div>
      <div class="cost-overview__value">{{ formatCurrency(totalCost) }}</div>
    </div>
    <div class="cost-overview__kpi">
      <div class="cost-overview__label">
        Avg Cost / Session
        <InfoTooltip text="Average cost per active day. Calculated by dividing total cost by number of days with activity. Lower is better — shorter prompts and prompt caching help reduce this." />
      </div>
      <div class="cost-overview__value">{{ formatCurrency(avgCostPerSession) }}</div>
    </div>
    <div class="cost-overview__kpi">
      <div class="cost-overview__label">
        7-Day Trend
        <InfoTooltip text="Compares your last 7 days of spending to the previous 7 days. Green (down) means spending decreased. Red (up) means costs are rising." />
      </div>
      <div class="cost-overview__value cost-overview__value--trend" :class="trendClass">
        <span class="cost-overview__arrow">{{ trendArrow }}</span>
        {{ trendLabel }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import InfoTooltip from '../InfoTooltip.vue';

const props = defineProps<{
  totalCost: number;
  byDay: Array<{ date: string; costUsd: number }>;
  sessionCount?: number;
}>();

function formatCurrency(val: number): string {
  return val < 1 ? `$${val.toFixed(4)}` : `$${val.toFixed(2)}`;
}

const avgCostPerSession = computed(() => {
  const count = props.sessionCount ?? props.byDay.length;
  if (count === 0) return 0;
  return props.totalCost / count;
});

const trendPercent = computed(() => {
  const days = props.byDay;
  if (days.length < 14) return null;

  const last7 = days.slice(-7).reduce((s, d) => s + d.costUsd, 0);
  const prior7 = days.slice(-14, -7).reduce((s, d) => s + d.costUsd, 0);

  if (prior7 === 0) return null;
  return ((last7 - prior7) / prior7) * 100;
});

const trendArrow = computed(() => {
  if (trendPercent.value === null) return '--';
  return trendPercent.value >= 0 ? '\u2191' : '\u2193';
});

const trendLabel = computed(() => {
  if (trendPercent.value === null) return 'N/A';
  return `${Math.abs(trendPercent.value).toFixed(1)}%`;
});

const trendClass = computed(() => {
  if (trendPercent.value === null) return '';
  return trendPercent.value >= 0
    ? 'cost-overview__value--up'
    : 'cost-overview__value--down';
});
</script>

<style lang="scss" scoped>
.cost-overview {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: $space-4;

  @include mobile {
    grid-template-columns: 1fr;
  }

  &__kpi {
    @include card;
    padding: $space-4;
    display: flex;
    flex-direction: column;
    gap: $space-1;
  }

  &__label {
    display: flex;
    align-items: center;
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-weight: $font-weight-medium;
  }

  &__value {
    font-size: $font-xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);

    &--up {
      color: var(--color-error);
    }

    &--down {
      color: var(--color-success);
    }
  }

  &__arrow {
    margin-right: $space-1;
  }
}
</style>
