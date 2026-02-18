<template>
  <div class="settings-page">
    <h1 class="settings-page__heading">Settings</h1>

    <section class="settings-page__section">
      <h2 class="settings-page__section-title">Appearance</h2>
      <div class="settings-page__section-content">
        <ThemeToggle />
      </div>
    </section>

    <section class="settings-page__section">
      <h2 class="settings-page__section-title">Privacy</h2>
      <div class="settings-page__section-content">
        <PrivacyToggle />
      </div>
    </section>

    <section class="settings-page__section">
      <h2 class="settings-page__section-title">Info</h2>
      <div class="settings-page__section-content">
        <dl class="settings-page__info-list">
          <div class="settings-page__info-row">
            <dt class="settings-page__info-label">Version</dt>
            <dd class="settings-page__info-value">{{ version }}</dd>
          </div>
          <div class="settings-page__info-row">
            <dt class="settings-page__info-label">Scan Directory</dt>
            <dd class="settings-page__info-value settings-page__info-value--mono">{{ scanDirectory }}</dd>
          </div>
        </dl>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import ThemeToggle from '../components/settings/ThemeToggle.vue';
import PrivacyToggle from '../components/settings/PrivacyToggle.vue';

const version = '0.1.0';
const scanDirectory = '~/.claude/projects';
</script>

<style lang="scss" scoped>
.settings-page {
  display: flex;
  flex-direction: column;
  gap: $space-6;
  max-width: 640px;

  &__heading {
    font-size: $font-2xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
  }

  &__section {
    @include card;
    padding: $space-4;
  }

  &__section-title {
    font-size: $font-md;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-4;
    padding-bottom: $space-3;
    border-bottom: 1px solid var(--color-border-primary);
  }

  &__section-content {
    // wrapper for section body
  }

  &__info-list {
    display: flex;
    flex-direction: column;
    gap: $space-3;
  }

  &__info-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $space-4;
  }

  &__info-label {
    font-size: $font-sm;
    color: var(--color-text-tertiary);
    font-weight: $font-weight-medium;
  }

  &__info-value {
    font-size: $font-sm;
    color: var(--color-text-primary);

    &--mono {
      font-family: 'JetBrains Mono', monospace;
      font-size: $font-xs;
      background: var(--color-bg-sunken);
      padding: $space-1 $space-2;
      border-radius: $radius-sm;
    }
  }
}
</style>
