import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiGet } from '../composables/useApi';

interface DailyActivity {
  date: string;
  sessionCount: number;
  messageCount: number;
  costUsd: number;
  tokenCount: number;
}

interface OverviewStats {
  totalSessions: number;
  totalCostUsd: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  avgCostPerSession: number;
  activeSessions: number;
  dailyActivity: DailyActivity[];
}

export const useOverviewStore = defineStore('overview', () => {
  const stats = ref<OverviewStats | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetch() {
    loading.value = true;
    error.value = null;
    try {
      stats.value = await apiGet<OverviewStats>('/api/stats/overview');
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err);
    } finally {
      loading.value = false;
    }
  }

  return { stats, loading, error, fetch };
});
