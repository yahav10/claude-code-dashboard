import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { apiGet } from '../composables/useApi';

interface SessionListItem {
  id: string;
  projectPath: string;
  gitBranch: string | null;
  firstPrompt: string | null;
  messageCount: number;
  createdAt: string;
  modifiedAt: string;
  durationMs: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCacheReadTokens: number;
  totalCostUsd: number;
  toolCallCount: number;
  errorCount: number;
  modelsUsed: string[];
  uniqueTools: string[];
}

interface SessionListResponse {
  items: SessionListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface SessionFilters {
  search?: string;
  model?: string;
  project?: string;
  dateFrom?: string;
  dateTo?: string;
  costMin?: number;
  costMax?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const useSessionsStore = defineStore('sessions', () => {
  const items = ref<SessionListItem[]>([]);
  const total = ref(0);
  const page = ref(1);
  const limit = ref(50);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const filters = ref<SessionFilters>({});

  const totalPages = computed(() => Math.ceil(total.value / limit.value));

  async function fetch(overrides?: Partial<SessionFilters>) {
    const params = { ...filters.value, ...overrides, page: page.value, limit: limit.value };
    const searchParams = new URLSearchParams();
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== null && val !== '') {
        searchParams.set(key, String(val));
      }
    }

    loading.value = true;
    error.value = null;
    try {
      const res = await apiGet<SessionListResponse>(`/api/sessions?${searchParams}`);
      items.value = res.items;
      total.value = res.total;
      page.value = res.page;
      limit.value = res.limit;
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err);
    } finally {
      loading.value = false;
    }
  }

  function setFilters(newFilters: SessionFilters) {
    filters.value = newFilters;
    page.value = 1;
  }

  function setPage(p: number) {
    page.value = p;
  }

  return { items, total, page, limit, totalPages, loading, error, filters, fetch, setFilters, setPage };
});
