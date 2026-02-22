<template>
  <div class="savings">
    <h3 class="savings__title">
      Cache Savings Breakdown
      <InfoTooltip text="Compares what you actually paid vs. what you would have paid without caching. The difference is your net savings after accounting for cache creation overhead." />
    </h3>

    <div class="savings__bars">
      <!-- What you paid -->
      <div class="savings__row">
        <div class="savings__label">
          <span class="savings__dot savings__dot--paid"></span>
          Actual Cost (paid)
        </div>
        <div class="savings__bar-track">
          <div
            class="savings__bar savings__bar--paid"
            :style="{ width: paidPercent + '%' }"
          ></div>
        </div>
        <span class="savings__amount">{{ formatCurrency(actualCost) }}</span>
      </div>

      <!-- What cache saved -->
      <div class="savings__row">
        <div class="savings__label">
          <span class="savings__dot savings__dot--saved"></span>
          Cache Savings
        </div>
        <div class="savings__bar-track">
          <div
            class="savings__bar savings__bar--saved"
            :style="{ width: savedPercent + '%' }"
          ></div>
        </div>
        <span class="savings__amount savings__amount--saved">{{ formatCurrency(estimatedSavings) }}</span>
      </div>

      <!-- Cache creation overhead -->
      <div class="savings__row">
        <div class="savings__label">
          <span class="savings__dot savings__dot--creation"></span>
          Cache Creation Cost
        </div>
        <div class="savings__bar-track">
          <div
            class="savings__bar savings__bar--creation"
            :style="{ width: creationPercent + '%' }"
          ></div>
        </div>
        <span class="savings__amount">{{ formatCurrency(creationCost) }}</span>
      </div>
    </div>

    <div class="savings__footer">
      <div class="savings__stat">
        <span class="savings__stat-label">
          Without Cache
          <InfoTooltip text="What your total cost would have been if all tokens were processed at full input pricing, with no caching." position="top" />
        </span>
        <span class="savings__stat-value">{{ formatCurrency(hypotheticalCost) }}</span>
      </div>
      <div class="savings__stat">
        <span class="savings__stat-label">
          With Cache
          <InfoTooltip text="Your actual bill — the amount you were charged with prompt caching active." position="top" />
        </span>
        <span class="savings__stat-value savings__stat-value--good">{{ formatCurrency(actualCost) }}</span>
      </div>
      <div class="savings__stat">
        <span class="savings__stat-label">
          Net Savings
          <InfoTooltip text="Total savings minus cache creation overhead. This is the real money you saved by having prompt caching enabled." position="top" />
        </span>
        <span class="savings__stat-value savings__stat-value--accent">
          {{ formatCurrency(netSavings) }}
          <span class="savings__pct">({{ netSavingsPercent }}%)</span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import InfoTooltip from '../InfoTooltip.vue';

const props = defineProps<{
  totalCostUsd: number;
  estimatedSavingsUsd: number;
  totalCacheReadTokens: number;
  totalCacheCreationTokens: number;
  totalInputTokens: number;
}>();

// Actual cost paid
const actualCost = computed(() => props.totalCostUsd);

// What cache saved (from server calculation: cache_read * avg_cost_per_token * 0.9)
const estimatedSavings = computed(() => props.estimatedSavingsUsd);

// Cache creation costs ~25% more than regular input tokens
// Estimate: creation_tokens * (avg_input_price * 1.25)
const creationCost = computed(() => {
  const totalTokens = props.totalInputTokens + props.totalCacheReadTokens;
  if (totalTokens === 0) return 0;
  const avgCostPerToken = props.totalCostUsd / totalTokens;
  return props.totalCacheCreationTokens * avgCostPerToken * 1.25;
});

// What it would cost without caching (actual + savings)
const hypotheticalCost = computed(() => actualCost.value + estimatedSavings.value);

// Net savings after accounting for creation overhead
const netSavings = computed(() => Math.max(0, estimatedSavings.value - creationCost.value));

const netSavingsPercent = computed(() => {
  if (hypotheticalCost.value === 0) return '0';
  return ((netSavings.value / hypotheticalCost.value) * 100).toFixed(1);
});

// Bar percentages relative to the largest value
const maxVal = computed(() => Math.max(actualCost.value, estimatedSavings.value, creationCost.value, 1));
const paidPercent = computed(() => (actualCost.value / maxVal.value) * 100);
const savedPercent = computed(() => (estimatedSavings.value / maxVal.value) * 100);
const creationPercent = computed(() => (creationCost.value / maxVal.value) * 100);

function formatCurrency(val: number): string {
  if (val >= 100) return `$${val.toFixed(0)}`;
  if (val >= 1) return `$${val.toFixed(2)}`;
  return `$${val.toFixed(4)}`;
}
</script>

<style lang="scss" scoped>
.savings {
  @include card;
  padding: $space-4;

  &__title {
    display: flex;
    align-items: center;
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-4;
  }

  &__bars {
    display: flex;
    flex-direction: column;
    gap: $space-3;
  }

  &__row {
    display: grid;
    grid-template-columns: 160px 1fr 80px;
    align-items: center;
    gap: $space-3;

    @include mobile {
      grid-template-columns: 120px 1fr 70px;
    }
  }

  &__label {
    display: flex;
    align-items: center;
    gap: $space-2;
    font-size: $font-xs;
    color: var(--color-text-secondary);
    white-space: nowrap;
  }

  &__dot {
    width: 8px;
    height: 8px;
    border-radius: $radius-full;
    flex-shrink: 0;

    &--paid { background: #a78bfa; }
    &--saved { background: #4ade80; }
    &--creation { background: #fb923c; }
  }

  &__bar-track {
    height: 20px;
    background: var(--color-bg-tertiary);
    border-radius: $radius-sm;
    overflow: hidden;
  }

  &__bar {
    height: 100%;
    border-radius: $radius-sm;
    @include transition(width);

    &--paid {
      background: linear-gradient(90deg, rgba(167, 139, 250, 0.6), #a78bfa);
    }

    &--saved {
      background: linear-gradient(90deg, rgba(74, 222, 128, 0.6), #4ade80);
    }

    &--creation {
      background: linear-gradient(90deg, rgba(251, 146, 60, 0.6), #fb923c);
    }
  }

  &__amount {
    font-size: $font-sm;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    text-align: right;
    font-variant-numeric: tabular-nums;

    &--saved {
      color: var(--color-success);
    }
  }

  &__footer {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: $space-4;
    margin-top: $space-4;
    padding-top: $space-4;
    border-top: 1px solid var(--color-border-primary);

    @include mobile {
      grid-template-columns: 1fr;
    }
  }

  &__stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__stat-label {
    display: flex;
    align-items: center;
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-weight: $font-weight-medium;
  }

  &__stat-value {
    font-size: $font-lg;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    font-variant-numeric: tabular-nums;

    &--good {
      color: var(--color-success);
    }

    &--accent {
      color: var(--color-accent-blue);
    }
  }

  &__pct {
    font-size: $font-xs;
    font-weight: $font-weight-medium;
    opacity: 0.7;
  }
}
</style>
