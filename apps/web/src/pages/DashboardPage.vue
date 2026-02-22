<template>
  <div class="dashboard">
    <LiveBanner />

    <div v-if="loading" class="dashboard__loading">
      <div class="skeleton" style="height: 240px"></div>
      <div class="skeleton" style="height: 240px"></div>
      <div class="skeleton" style="height: 240px"></div>
      <div class="skeleton" style="height: 240px"></div>
    </div>

    <template v-else-if="stats">
      <div class="dashboard__charts">
        <DailyActivityChart :data="dailyActivity" />
        <CostTrendChart :data="costByDay" />
        <ModelDistributionChart :data="modelData" />
        <ActivityHeatmap :data="dailyActivity" />
      </div>

      <ModelUsageOverTime v-if="modelByDay.length > 0" :data="modelByDay" />

      <RecentSessionsTable :sessions="recentSessions" />
    </template>

    <div v-else-if="error" class="dashboard__error">
      <p>Failed to load dashboard data: {{ error }}</p>
      <button @click="overviewStore.fetch()">Retry</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useOverviewStore } from '../stores/overview';
import { useSessionsStore } from '../stores/sessions';
import LiveBanner from '../components/LiveBanner.vue';
import DailyActivityChart from '../components/charts/DailyActivityChart.vue';
import CostTrendChart from '../components/charts/CostTrendChart.vue';
import ModelDistributionChart from '../components/charts/ModelDistributionChart.vue';
import ActivityHeatmap from '../components/charts/ActivityHeatmap.vue';
import RecentSessionsTable from '../components/RecentSessionsTable.vue';
import ModelUsageOverTime from '../components/dashboard/ModelUsageOverTime.vue';
import { apiGet } from '../composables/useApi';

interface ModelStat {
  model: string;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCostUsd: number;
}

interface ModelDayEntry {
  date: string;
  model: string;
  messageCount: number;
  costUsd: number;
}

const overviewStore = useOverviewStore();
const sessionsStore = useSessionsStore();
const { stats, loading, error } = storeToRefs(overviewStore);

const modelStatsData = ref<ModelStat[]>([]);
const modelByDay = ref<ModelDayEntry[]>([]);

const dailyActivity = computed(() =>
  (stats.value?.dailyActivity ?? []).slice().reverse(),
);

const costByDay = computed(() =>
  dailyActivity.value.map((d) => ({ date: d.date, costUsd: d.costUsd })),
);

const modelData = computed(() => modelStatsData.value);

const recentSessions = computed(() =>
  sessionsStore.items.slice(0, 10).map((s) => ({
    id: s.id,
    createdAt: s.createdAt,
    projectPath: s.projectPath,
    messageCount: s.messageCount,
    totalCostUsd: s.totalCostUsd,
    durationMs: s.durationMs,
  })),
);

onMounted(async () => {
  overviewStore.fetch();
  sessionsStore.fetch({ limit: 10, sort: 'modifiedAt', order: 'desc' });

  try {
    const res = await apiGet<{ models: ModelStat[]; byDay: ModelDayEntry[] }>('/api/stats/models');
    modelStatsData.value = res.models;
    modelByDay.value = res.byDay ?? [];
  } catch { /* ignore */ }
});
</script>

<style lang="scss" scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: $space-4;

  &__charts {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: $space-4;

    @include mobile {
      grid-template-columns: 1fr;
    }
  }

  &__loading {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: $space-4;
  }

  &__error {
    @include card;
    padding: $space-8;
    text-align: center;
    color: var(--color-error);

    button {
      margin-top: $space-4;
      padding: $space-2 $space-6;
      background: var(--color-accent-blue);
      color: var(--color-text-inverse);
      border-radius: $radius-md;
    }
  }
}
</style>
