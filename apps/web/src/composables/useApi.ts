import { ref, type Ref } from 'vue';

interface ApiResult<T> {
  data: Ref<T | null>;
  error: Ref<string | null>;
  loading: Ref<boolean>;
  execute: () => Promise<void>;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error: ${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export function useApi<T>(url: string | Ref<string>): ApiResult<T> {
  const data = ref<T | null>(null) as Ref<T | null>;
  const error = ref<string | null>(null);
  const loading = ref(false);

  async function execute() {
    loading.value = true;
    error.value = null;
    try {
      const endpoint = typeof url === 'string' ? url : url.value;
      data.value = await fetchJson<T>(endpoint);
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err);
    } finally {
      loading.value = false;
    }
  }

  return { data, error, loading, execute };
}

// Direct fetch helpers for store actions
export async function apiGet<T>(url: string): Promise<T> {
  return fetchJson<T>(url);
}
