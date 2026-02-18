<template>
  <div class="theme-toggle">
    <fieldset class="theme-toggle__fieldset">
      <legend class="theme-toggle__legend">Theme</legend>
      <div class="theme-toggle__options">
        <label
          v-for="option in options"
          :key="option.value"
          class="theme-toggle__option"
          :class="{ 'theme-toggle__option--active': settings.theme === option.value }"
        >
          <input
            type="radio"
            :value="option.value"
            :checked="settings.theme === option.value"
            class="theme-toggle__radio"
            @change="settings.theme = option.value"
          />
          <span class="theme-toggle__label">{{ option.label }}</span>
        </label>
      </div>
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import { useSettingsStore, type Theme } from '../../stores/settings';

const settings = useSettingsStore();

const options: Array<{ value: Theme; label: string }> = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'high-contrast', label: 'High Contrast' },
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
    cursor: pointer;
    @include transition(background-color, border-color);

    &:hover {
      background: var(--color-bg-hover);
    }

    &--active {
      border-color: var(--color-accent-blue);
      background: rgba(59, 130, 246, 0.1);
    }
  }

  &__radio {
    accent-color: var(--color-accent-blue);
  }

  &__label {
    font-size: $font-sm;
    color: var(--color-text-primary);
    user-select: none;
  }
}
</style>
