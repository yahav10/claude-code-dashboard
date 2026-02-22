<template>
  <div class="cache-kpis">
    <!-- Cache Hit Rate with SVG ring -->
    <div class="cache-kpis__card">
      <div class="cache-kpis__label">
        Cache Hit Rate
        <InfoTooltip text="Percentage of input tokens served from Claude's prompt cache instead of being re-processed. Higher is better — cached tokens cost ~90% less than regular input tokens." />
      </div>
      <div class="cache-kpis__ring-row">
        <svg class="cache-kpis__ring" viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="20" fill="none" stroke="var(--color-bg-tertiary)" stroke-width="4" />
          <circle
            cx="24" cy="24" r="20"
            fill="none"
            stroke="#60a5fa"
            stroke-width="4"
            stroke-linecap="round"
            :stroke-dasharray="`${cacheHitRate * 125.6} 125.6`"
            transform="rotate(-90 24 24)"
          />
        </svg>
        <div>
          <div class="cache-kpis__value cache-kpis__value--accent">
            {{ (cacheHitRate * 100).toFixed(1) }}%
          </div>
          <div class="cache-kpis__desc">{{ hitRateLabel }}</div>
        </div>
      </div>
    </div>

    <!-- Tokens Saved -->
    <div class="cache-kpis__card">
      <div class="cache-kpis__label">
        Tokens Served from Cache
        <InfoTooltip text="Total input tokens served from the prompt cache. These tokens were already processed in a previous request and didn't need re-computation, saving you money." />
      </div>
      <div class="cache-kpis__value">{{ formatTokens(totalCacheReadTokens) }}</div>
      <div class="cache-kpis__desc">
        of {{ formatTokens(totalCacheReadTokens + totalInputTokens) }} total input tokens
      </div>
    </div>

    <!-- Estimated Savings -->
    <div class="cache-kpis__card">
      <div class="cache-kpis__label">
        Estimated Savings
        <InfoTooltip text="Estimated dollar savings from prompt caching. Cache reads cost ~90% less than regular input pricing. This is what you saved compared to processing all tokens from scratch." />
      </div>
      <div class="cache-kpis__value cache-kpis__value--success">
        {{ formatCurrency(estimatedSavingsUsd) }}
      </div>
      <div class="cache-kpis__desc">
        Cache reads cost ~90% less than full input pricing
      </div>
    </div>

    <!-- Cache Creation Tokens -->
    <div class="cache-kpis__card">
      <div class="cache-kpis__label">
        Cache Creation
        <InfoTooltip text="Tokens used to populate new cache entries. Creation costs ~25% more than regular input, but pays off when the same prompt prefix is reused. A low creation-to-read ratio means efficient caching." />
      </div>
      <div class="cache-kpis__value">{{ formatTokens(totalCacheCreationTokens) }}</div>
      <div class="cache-kpis__desc">
        {{ creationRatio }}x creation-to-read ratio
        <span :class="creationRatioClass">{{ creationRatioLabel }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import InfoTooltip from '../InfoTooltip.vue';

const props = defineProps<{
  cacheHitRate: number;
  totalCacheReadTokens: number;
  totalCacheCreationTokens: number;
  totalInputTokens: number;
  estimatedSavingsUsd: number;
}>();

const hitRateLabel = computed(() => {
  if (props.cacheHitRate >= 0.7) return 'Excellent';
  if (props.cacheHitRate >= 0.4) return 'Good';
  if (props.cacheHitRate >= 0.2) return 'Fair';
  return 'Low';
});

const creationRatio = computed(() => {
  if (props.totalCacheReadTokens === 0) return '0.0';
  return (props.totalCacheCreationTokens / props.totalCacheReadTokens).toFixed(1);
});

const creationRatioClass = computed(() => {
  const ratio = props.totalCacheReadTokens > 0
    ? props.totalCacheCreationTokens / props.totalCacheReadTokens
    : 999;
  if (ratio < 0.3) return 'cache-kpis__tag--good';
  if (ratio < 1) return 'cache-kpis__tag--fair';
  return 'cache-kpis__tag--bad';
});

const creationRatioLabel = computed(() => {
  const ratio = props.totalCacheReadTokens > 0
    ? props.totalCacheCreationTokens / props.totalCacheReadTokens
    : 999;
  if (ratio < 0.3) return '(efficient)';
  if (ratio < 1) return '(moderate)';
  return '(high overhead)';
});

function formatTokens(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
  return String(val);
}

function formatCurrency(val: number): string {
  if (val >= 100) return `$${val.toFixed(0)}`;
  if (val >= 1) return `$${val.toFixed(2)}`;
  return `$${val.toFixed(4)}`;
}
</script>

<style lang="scss" scoped>
.cache-kpis {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: $space-4;

  @include mobile {
    grid-template-columns: repeat(2, 1fr);
  }

  &__card {
    @include card;
    padding: $space-4;
    display: flex;
    flex-direction: column;
    gap: $space-1;
  }

  &__label {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-weight: $font-weight-medium;
  }

  &__ring-row {
    display: flex;
    align-items: center;
    gap: $space-3;
  }

  &__ring {
    width: 48px;
    height: 48px;
    flex-shrink: 0;
  }

  &__value {
    font-size: $font-xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    font-variant-numeric: tabular-nums;

    &--accent {
      color: var(--color-accent-blue);
    }

    &--success {
      color: var(--color-success);
    }
  }

  &__desc {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    line-height: 1.4;
    margin-top: 2px;
  }

  &__tag--good {
    color: var(--color-success);
    font-weight: $font-weight-semibold;
  }

  &__tag--fair {
    color: var(--color-warning);
    font-weight: $font-weight-semibold;
  }

  &__tag--bad {
    color: var(--color-error);
    font-weight: $font-weight-semibold;
  }
}
</style>
