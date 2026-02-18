<template>
  <div class="kpi-card">
    <div class="kpi-card__label">{{ label }}</div>
    <div class="kpi-card__value">{{ formattedValue }}</div>
    <div v-if="subtext" class="kpi-card__subtext">{{ subtext }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  label: string;
  value: number | string;
  format?: 'number' | 'currency' | 'tokens' | 'duration';
  subtext?: string;
}>();

const formattedValue = computed(() => {
  const val = props.value;
  if (typeof val === 'string') return val;

  switch (props.format) {
    case 'currency':
      return val < 1 ? `$${val.toFixed(4)}` : `$${val.toFixed(2)}`;
    case 'tokens':
      if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
      if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
      return String(val);
    case 'duration': {
      const totalSec = Math.floor(val / 1000);
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      if (h > 0) return `${h}h ${m}m`;
      return `${m}m`;
    }
    default:
      return val.toLocaleString();
  }
});
</script>

<style lang="scss" scoped>
.kpi-card {
  @include card;
  padding: $space-4;
  display: flex;
  flex-direction: column;
  gap: $space-1;
  min-width: 0;

  &__label {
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
    @include truncate;
  }

  &__subtext {
    font-size: $font-xs;
    color: var(--color-text-secondary);
  }
}
</style>
