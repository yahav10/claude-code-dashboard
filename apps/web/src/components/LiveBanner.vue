<template>
  <div v-if="liveStore.activeSessions.length > 0" class="live-banner animate-slide-in">
    <span class="live-banner__dot"></span>
    <span class="live-banner__text">
      {{ liveStore.activeSessions.length }} active session{{ liveStore.activeSessions.length > 1 ? 's' : '' }}
    </span>
    <span class="live-banner__cost">
      Burn rate: ${{ liveStore.totalLiveCost.toFixed(4) }}
    </span>
    <router-link to="/live" class="live-banner__link">View &rarr;</router-link>
  </div>
</template>

<script setup lang="ts">
import { useLiveStore } from '../stores/live';
const liveStore = useLiveStore();
</script>

<style lang="scss" scoped>
.live-banner {
  @include card;
  padding: $space-3 $space-4;
  display: flex;
  align-items: center;
  gap: $space-3;
  background: rgba(74, 222, 128, 0.08);
  border-color: rgba(74, 222, 128, 0.2);

  &__dot {
    width: 8px;
    height: 8px;
    border-radius: $radius-full;
    background: var(--color-success);
    animation: pulse 2s ease-in-out infinite;
  }

  &__text {
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    color: var(--color-success);
  }

  &__cost {
    font-size: $font-sm;
    color: var(--color-text-secondary);
  }

  &__link {
    margin-left: auto;
    font-size: $font-sm;
    color: var(--color-accent-blue);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}
</style>
