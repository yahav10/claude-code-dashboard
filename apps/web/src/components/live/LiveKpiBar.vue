<template>
  <div class="live-kpi-bar">
    <div class="live-kpi-bar__item">
      <span class="live-kpi-bar__label">Messages</span>
      <span class="live-kpi-bar__value">{{ messageCount }}</span>
    </div>
    <div class="live-kpi-bar__item">
      <span class="live-kpi-bar__label">Tokens In</span>
      <span class="live-kpi-bar__value">{{ formatTokens(tokensIn) }}</span>
    </div>
    <div class="live-kpi-bar__item">
      <span class="live-kpi-bar__label">Tokens Out</span>
      <span class="live-kpi-bar__value">{{ formatTokens(tokensOut) }}</span>
    </div>
    <div class="live-kpi-bar__item">
      <span class="live-kpi-bar__label">Cost</span>
      <span class="live-kpi-bar__value live-kpi-bar__value--cost">${{ costUsd.toFixed(4) }}</span>
    </div>
    <div class="live-kpi-bar__item">
      <span class="live-kpi-bar__label">Tool Calls</span>
      <span class="live-kpi-bar__value">{{ toolCalls }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  messageCount: number;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  toolCalls: number;
}>();

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
</script>

<style lang="scss" scoped>
.live-kpi-bar {
  display: flex;
  gap: $space-4;
  flex-wrap: wrap;

  &__item {
    @include card;
    padding: $space-3 $space-4;
    flex: 1;
    min-width: 120px;
    display: flex;
    flex-direction: column;
    gap: $space-1;
  }

  &__label {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    font-weight: $font-weight-medium;
  }

  &__value {
    font-size: $font-lg;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    font-variant-numeric: tabular-nums;

    &--cost {
      color: var(--color-accent-purple);
    }
  }
}
</style>
