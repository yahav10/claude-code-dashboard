<template>
  <div v-if="error" class="error-boundary">
    <div class="error-boundary__icon">!</div>
    <h3 class="error-boundary__title">Something went wrong</h3>
    <p class="error-boundary__message">{{ error }}</p>
    <button class="error-boundary__retry" @click="retry">Retry</button>
  </div>
  <slot v-else />
</template>

<script setup lang="ts">
import { ref, onErrorCaptured } from 'vue';

const error = ref<string | null>(null);

onErrorCaptured((err) => {
  error.value = err instanceof Error ? err.message : String(err);
  return false;
});

function retry() {
  error.value = null;
}
</script>

<style lang="scss" scoped>
.error-boundary {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: $space-4;
  padding: $space-12;
  text-align: center;

  &__icon {
    width: 48px;
    height: 48px;
    border-radius: $radius-full;
    background: var(--color-error);
    color: var(--color-text-inverse);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: $font-xl;
    font-weight: $font-weight-bold;
  }

  &__title {
    font-size: $font-lg;
    color: var(--color-text-primary);
  }

  &__message {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    max-width: 400px;
  }

  &__retry {
    padding: $space-2 $space-6;
    background: var(--color-accent-blue);
    color: var(--color-text-inverse);
    border-radius: $radius-md;
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    @include focus-ring;

    &:hover {
      opacity: 0.9;
    }
  }
}
</style>
