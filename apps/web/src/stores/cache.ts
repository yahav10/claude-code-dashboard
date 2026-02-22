import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiGet } from '../composables/useApi';

export interface CacheData {
  totalCacheReadTokens: number;
  totalCacheCreationTokens: number;
  totalInputTokens: number;
  cacheHitRate: number;
  estimatedSavingsUsd: number;
  byDay: Array<{
    date: string;
    cacheReadTokens: number;
    cacheCreationTokens: number;
    inputTokens: number;
    hitRate: number;
  }>;
  byModel: Array<{
    model: string;
    cacheReadTokens: number;
    cacheCreationTokens: number;
    inputTokens: number;
    costUsd: number;
    hitRate: number;
  }>;
}

export const useCacheStore = defineStore('cache', () => {
  const data = ref<CacheData | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetch() {
    loading.value = true;
    error.value = null;
    try {
      data.value = await apiGet<CacheData>('/api/stats/cache');
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err);
    } finally {
      loading.value = false;
    }
  }

  return { data, loading, error, fetch };
});
