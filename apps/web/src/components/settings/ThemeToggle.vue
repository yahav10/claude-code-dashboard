<template>
  <div class="theme-toggle">
    <fieldset class="theme-toggle__fieldset">
      <legend class="theme-toggle__legend">Theme</legend>
      <div class="theme-toggle__options">
        <button
          v-for="option in options"
          :key="option.value"
          type="button"
          class="theme-toggle__option"
          :class="{ 'theme-toggle__option--active': settings.theme === option.value }"
          @click="settings.theme = option.value"
        >
          <component :is="option.icon" :size="16" />
          <span class="theme-toggle__label">{{ option.label }}</span>
          <Check v-if="settings.theme === option.value" :size="14" class="theme-toggle__check" />
        </button>
      </div>
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import { useSettingsStore, type Theme } from '../../stores/settings';
import { Moon, Sun, MonitorDot, Check } from 'lucide-vue-next';
import type { Component } from 'vue';

const settings = useSettingsStore();

const options: Array<{ value: Theme; label: string; icon: Component }> = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'high-contrast', label: 'High Contrast', icon: MonitorDot },
];
</script>

<style lang="scss" scoped>
.theme-toggle {
  &__fieldset {
    border: none;
    padding: 0;
    margin: 0;
  }

  &__legend {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-3;
  }

  &__options {
    display: flex;
    gap: $space-2;
    flex-wrap: wrap;
  }

  &__option {
    display: flex;
    align-items: center;
    gap: $space-2;
    padding: $space-2 $space-4;
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    background: transparent;
    color: var(--color-text-secondary);
    font-size: $font-sm;
    cursor: pointer;
    @include transition(background-color, border-color, color);
    @include focus-ring;

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    &--active {
      border-color: var(--color-accent-blue);
      background: rgba(96, 165, 250, 0.08);
      color: var(--color-accent-blue);
    }
  }

  &__label {
    user-select: none;
  }

  &__check {
    margin-left: auto;
    color: var(--color-accent-blue);
  }
}
</style>
