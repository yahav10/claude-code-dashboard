import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiGet } from '../composables/useApi';

interface ToolStat {
  name: string;
  invocationCount: number;
  errorCount: number;
  errorRate: number;
  avgTokens: number;
}

export const useToolsStore = defineStore('tools', () => {
  const tools = ref<ToolStat[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetch() {
    loading.value = true;
    error.value = null;
    try {
      const res = await apiGet<{ tools: ToolStat[] }>('/api/stats/tools');
      tools.value = res.tools;
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err);
    } finally {
      loading.value = false;
    }
  }

  return { tools, loading, error, fetch };
});
