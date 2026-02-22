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
      <div class="kpi-card__label">{{ label }}</div>
      <div class="kpi-card__value">{{ formattedValue }}</div>
      <div v-if="subtext" class="kpi-card__subtext">{{ subtext }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  label: string;
  value: number | string;
  format?: 'number' | 'currency' | 'tokens' | 'duration';
  subtext?: string;
  accent?: string;
  icon?: string;
  change?: number;
}>();

const accentStyle = computed(() =>
  props.accent ? { '--kpi-accent': props.accent } as Record<string, string> : {},
);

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
  return props.change > 0 ? '\u2191' : '\u2193';
});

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
  --kpi-accent: var(--color-accent-blue);

  @include card;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  @include transition(box-shadow);

  &:hover {
    box-shadow: var(--shadow-md);
  }

  &__accent {
    height: 3px;
    background: var(--kpi-accent);
    opacity: 0.7;
  }

  &__body {
    padding: $space-3 $space-4;
    display: flex;
    flex-direction: column;
    gap: $space-1;
  }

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

  &__label {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    font-weight: $font-weight-semibold;
  }

  &__value {
    font-size: $font-xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    font-variant-numeric: tabular-nums;
    @include truncate;
  }

  &__subtext {
    font-size: $font-xs;
    color: var(--color-text-secondary);
  }
}
</style>
