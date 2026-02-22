<template>
  <div class="kpi-bar">
    <KpiCard
      label="Sessions"
      :value="stats?.totalSessions ?? 0"
      accent="var(--color-accent-blue)"
      icon='<rect x="2" y="2" width="12" height="10" rx="1" stroke="currentColor" stroke-width="1.5"/><path d="M5 7h6M5 9.5h4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>'
    />
    <KpiCard
      label="Total Cost"
      :value="stats?.totalCostUsd ?? 0"
      format="currency"
      accent="var(--color-accent-purple)"
      icon='<path d="M8 2v12M5 4.5h5a2 2 0 010 3.5H5.5a2 2 0 000 3.5h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
    />
    <KpiCard
      label="Total Tokens"
      :value="(stats?.totalInputTokens ?? 0) + (stats?.totalOutputTokens ?? 0)"
      format="tokens"
      accent="var(--color-accent-cyan)"
      icon='<path d="M2 8h4l2-5 3 10 2-5h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
    />
    <KpiCard
      label="Avg Cost / Session"
      :value="stats?.avgCostPerSession ?? 0"
      format="currency"
      accent="var(--color-accent-orange)"
      icon='<circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><path d="M8 4v4l3 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
    />
    <div class="kpi-bar__live" :class="{ 'kpi-bar__live--active': hasLive }">
      <div class="kpi-bar__live-accent" :class="{ 'kpi-bar__live-accent--active': hasLive }"></div>
      <div class="kpi-bar__live-body">
        <span class="kpi-bar__live-dot"></span>
        <span class="kpi-bar__live-text">
          {{ hasLive ? `${liveStore.activeSessions.length} Live` : 'No active' }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useOverviewStore } from '../stores/overview';
import { useLiveStore } from '../stores/live';
import KpiCard from './KpiCard.vue';

const overviewStore = useOverviewStore();
const liveStore = useLiveStore();
const { stats } = storeToRefs(overviewStore);

const hasLive = computed(() => liveStore.activeSessions.length > 0);

onMounted(() => {
  overviewStore.fetch();
});
</script>

<style lang="scss" scoped>
.kpi-bar {
  display: flex;
  gap: $space-3;
  padding: $space-3 $space-4;
  align-items: stretch;
  overflow-x: auto;
  @include custom-scrollbar;

  &__live {
    @include card;
    display: flex;
    flex-direction: column;
    min-width: 120px;
    overflow: hidden;
    @include transition(box-shadow);

    &:hover {
      box-shadow: var(--shadow-md);
    }
  }

  &__live-accent {
    height: 3px;
    background: var(--color-text-tertiary);
    opacity: 0.4;

    &--active {
      background: var(--color-success);
      opacity: 0.7;
    }
  }

  &__live-body {
    padding: $space-3 $space-4;
    display: flex;
    align-items: center;
    gap: $space-2;
    flex: 1;
  }

  &__live-dot {
    width: 8px;
    height: 8px;
    border-radius: $radius-full;
    background: var(--color-text-tertiary);
    flex-shrink: 0;

    .kpi-bar__live--active & {
      background: var(--color-success);
      animation: pulse 2s ease-in-out infinite;
    }
  }

  &__live-text {
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    color: var(--color-text-secondary);
    white-space: nowrap;

    .kpi-bar__live--active & {
      color: var(--color-success);
    }
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
</style>
