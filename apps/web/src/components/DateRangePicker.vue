<template>
  <div class="date-range">
    <button
      v-for="preset in presets"
      :key="preset.label"
      class="date-range__pill"
      :class="{ 'date-range__pill--active': activePreset === preset.label }"
      @click="selectPreset(preset)"
    >
      {{ preset.label }}
    </button>
    <div class="date-range__custom">
      <button class="date-range__pill" :class="{ 'date-range__pill--active': showCustom }" @click="toggleCustom">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1" y="2" width="12" height="11" rx="1" stroke="currentColor" stroke-width="1.3"/>
          <path d="M1 5h12M4 1v2M10 1v2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
        </svg>
      </button>
      <div v-if="showCustom" class="date-range__inputs">
        <input type="date" :value="from" class="date-range__input" @change="(e) => emitCustom((e.target as HTMLInputElement).value, to)" />
        <span class="date-range__separator">&ndash;</span>
        <input type="date" :value="to" class="date-range__input" @change="(e) => emitCustom(from, (e.target as HTMLInputElement).value)" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

interface Preset {
  label: string;
  days: number;
}

const emit = defineEmits<{
  change: [payload: { from: string; to: string }];
}>();

const presets: Preset[] = [
  { label: 'Last 24h', days: 1 },
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
];

const activePreset = ref('30d');
const showCustom = ref(false);
const from = ref('');
const to = ref('');

function selectPreset(preset: Preset) {
  activePreset.value = preset.label;
  showCustom.value = false;
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() - preset.days);
  from.value = start.toISOString().slice(0, 10);
  to.value = now.toISOString().slice(0, 10);
  emit('change', { from: from.value, to: to.value });
}

function toggleCustom() {
  showCustom.value = !showCustom.value;
  if (showCustom.value) activePreset.value = '';
}

function emitCustom(newFrom: string, newTo: string) {
  from.value = newFrom;
  to.value = newTo;
  activePreset.value = '';
  if (newFrom && newTo) {
    emit('change', { from: newFrom, to: newTo });
  }
}
</script>

<style lang="scss" scoped>
.date-range {
  display: flex;
  align-items: center;
  gap: $space-1;

  &__pill {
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
      background: rgba(96, 165, 250, 0.15);
      border-color: var(--color-accent-blue);
      color: var(--color-accent-blue);
    }
  }

  &__custom {
    display: flex;
    align-items: center;
    gap: $space-2;
    position: relative;
  }

  &__inputs {
    position: absolute;
    top: calc(100% + $space-2);
    right: 0;
    display: flex;
    align-items: center;
    gap: $space-1;
    padding: $space-2;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    z-index: 10;
    white-space: nowrap;
  }

  &__input {
    padding: $space-1 $space-2;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-sm;
    color: var(--color-text-primary);
    font-size: $font-xs;

    &:focus {
      border-color: var(--color-border-focus);
      outline: none;
    }
  }

  &__separator {
    color: var(--color-text-tertiary);
  }
}
</style>
