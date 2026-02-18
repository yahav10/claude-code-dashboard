<template>
  <div class="kpi-bar">
    <KpiCard label="Sessions" :value="stats?.totalSessions ?? 0" />
    <KpiCard label="Total Cost" :value="stats?.totalCostUsd ?? 0" format="currency" />
    <KpiCard label="Total Tokens" :value="(stats?.totalInputTokens ?? 0) + (stats?.totalOutputTokens ?? 0)" format="tokens" />
    <KpiCard label="Avg Cost / Session" :value="stats?.avgCostPerSession ?? 0" format="currency" />
    <div class="kpi-bar__live" :class="{ 'kpi-bar__live--active': liveStore.activeSessions.length > 0 }">
      <span class="kpi-bar__live-dot"></span>
      <span>{{ liveStore.activeSessions.length > 0 ? `${liveStore.activeSessions.length} Live` : 'No active' }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useOverviewStore } from '../stores/overview';
import { useLiveStore } from '../stores/live';
import KpiCard from './KpiCard.vue';

const overviewStore = useOverviewStore();
const liveStore = useLiveStore();
const { stats } = storeToRefs(overviewStore);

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

  &__live {
    @include card;
    padding: $space-3 $space-4;
    display: flex;
    align-items: center;
    gap: $space-2;
    font-size: $font-sm;
    color: var(--color-text-secondary);
    white-space: nowrap;

    &--active {
      color: var(--color-success);
    }
  }

  &__live-dot {
    width: 8px;
    height: 8px;
    border-radius: $radius-full;
    background: var(--color-text-tertiary);

    .kpi-bar__live--active & {
      background: var(--color-success);
      animation: pulse 2s ease-in-out infinite;
    }
  }
}
</style>
