import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiGet } from '../composables/useApi';

interface CostBreakdown {
  totalCostUsd: number;
  byModel: Array<{ model: string; inputCost: number; outputCost: number; totalCost: number }>;
  byDay: Array<{ date: string; costUsd: number }>;
  forecast30d: number | null;
}

export const useCostsStore = defineStore('costs', () => {
  const data = ref<CostBreakdown | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetch() {
    loading.value = true;
    error.value = null;
    try {
      data.value = await apiGet<CostBreakdown>('/api/stats/costs');
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err);
    } finally {
      loading.value = false;
    }
  }

  return { data, loading, error, fetch };
});
