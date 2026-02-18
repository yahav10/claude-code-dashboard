<template>
  <div class="privacy-toggle">
    <div class="privacy-toggle__row">
      <div class="privacy-toggle__info">
        <span class="privacy-toggle__label">Privacy Mode</span>
        <p class="privacy-toggle__description">
          When enabled, sensitive data such as file paths, session content, and project names
          will be masked in the UI. Useful for screen sharing or presentations.
        </p>
      </div>
      <button
        class="privacy-toggle__switch"
        :class="{ 'privacy-toggle__switch--on': settings.privacyMode }"
        role="switch"
        :aria-checked="settings.privacyMode"
        @click="settings.privacyMode = !settings.privacyMode"
      >
        <span class="privacy-toggle__knob"></span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSettingsStore } from '../../stores/settings';

const settings = useSettingsStore();
</script>

<style lang="scss" scoped>
.privacy-toggle {
  &__row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: $space-4;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__label {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
  }

  &__description {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    margin-top: $space-1;
    line-height: 1.5;
  }

  &__switch {
    flex-shrink: 0;
    width: 44px;
    height: 24px;
    border-radius: $radius-full;
    background: var(--color-bg-sunken);
    border: 1px solid var(--color-border-primary);
    padding: 2px;
    cursor: pointer;
    position: relative;
    @include transition(background-color, border-color);

    &--on {
      background: var(--color-accent-blue);
      border-color: var(--color-accent-blue);

      .privacy-toggle__knob {
        transform: translateX(20px);
      }
    }
  }

  &__knob {
    display: block;
    width: 18px;
    height: 18px;
    border-radius: $radius-full;
    background: white;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
    @include transition(transform);
  }
}
</style>
