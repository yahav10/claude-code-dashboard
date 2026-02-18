import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { apiGet } from '../composables/useApi';

interface Insight {
  id: string;
  rule: string;
  severity: 'info' | 'warning' | 'critical';
  category: string;
  sessionId: string | null;
  title: string;
  description: string;
  recommendation: string;
  data: Record<string, unknown>;
}

export const useInsightsStore = defineStore('insights', () => {
  const insights = ref<Insight[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const filterSeverity = ref<string | null>(null);
  const filterCategory = ref<string | null>(null);

  const filtered = computed(() => {
    let result = insights.value;
    if (filterSeverity.value) {
      result = result.filter((i) => i.severity === filterSeverity.value);
    }
    if (filterCategory.value) {
      result = result.filter((i) => i.category === filterCategory.value);
    }
    return result;
  });

  const criticalCount = computed(() => insights.value.filter((i) => i.severity === 'critical').length);
  const warningCount = computed(() => insights.value.filter((i) => i.severity === 'warning').length);

  async function fetch() {
    loading.value = true;
    error.value = null;
    try {
      const res = await apiGet<{ insights: Insight[] }>('/api/insights');
      insights.value = res.insights;
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err);
    } finally {
      loading.value = false;
    }
  }

  return { insights, filtered, criticalCount, warningCount, loading, error, filterSeverity, filterCategory, fetch };
});
