<template>
  <header class="app-header">
    <div class="app-header__left">
      <h1 class="app-header__title">{{ pageTitle }}</h1>
      <div v-if="hasLive" class="app-header__live-badge">
        <span class="app-header__live-dot"></span>
        <span>{{ liveStore.activeSessions.length }} LIVE SESSIONS</span>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useLiveStore } from '../stores/live';

const route = useRoute();
const liveStore = useLiveStore();

const hasLive = computed(() => liveStore.activeSessions.length > 0);

const pageTitles: Record<string, string> = {
  dashboard: 'Overview',
  sessions: 'Sessions',
  'session-detail': 'Session Detail',
  timeline: 'Timeline',
  live: 'Live Monitor',
  agent: 'Agent',
  costs: 'Costs & Analytics',
  tools: 'Tools & Skills',
  insights: 'Insights & Diagnostics',
  settings: 'Settings',
};

const pageTitle = computed(() => {
  const name = route.name as string;
  return pageTitles[name] ?? 'CSI';
});
</script>

<style lang="scss" scoped>
.app-header {
  @include glass;
  border-radius: 0;
  border-left: none;
  border-right: none;
  border-top: none;
  display: flex;
  align-items: center;
  padding: 0 $space-4;
  height: $header-height;
  flex-shrink: 0;
  gap: $space-4;
  z-index: $z-sticky;

  &__left {
    display: flex;
    align-items: center;
    gap: $space-3;
  }

  &__title {
    font-size: $font-lg;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    margin: 0;
  }

  &__live-badge {
    display: inline-flex;
    align-items: center;
    gap: $space-1;
    padding: $space-1 $space-2;
    border-radius: $radius-full;
    background: rgba(74, 222, 128, 0.15);
    border: 1px solid rgba(74, 222, 128, 0.3);
    color: var(--color-success);
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    letter-spacing: 0.03em;
  }

  &__live-dot {
    width: 6px;
    height: 6px;
    border-radius: $radius-full;
    background: var(--color-success);
    animation: pulse 2s ease-in-out infinite;
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
</style>
