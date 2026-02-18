import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiGet } from '../composables/useApi';

interface SessionDetail {
  session: Record<string, unknown>;
  messages: Array<Record<string, unknown>>;
}

interface TimelineEvent {
  id: string;
  lane: string;
  type: string;
  startTime: string;
  endTime: string | null;
  durationMs: number;
  label: string;
  model: string | null;
  tokens: number | null;
  isError: boolean;
  parentId: string | null;
  toolName: string | null;
}

export const useDetailStore = defineStore('detail', () => {
  const session = ref<Record<string, unknown> | null>(null);
  const messages = ref<Array<Record<string, unknown>>>([]);
  const timeline = ref<TimelineEvent[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchSession(id: string) {
    loading.value = true;
    error.value = null;
    try {
      const res = await apiGet<SessionDetail>(`/api/sessions/${id}`);
      session.value = res.session;
      messages.value = res.messages;
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err);
    } finally {
      loading.value = false;
    }
  }

  async function fetchTimeline(id: string) {
    try {
      const res = await apiGet<{ events: TimelineEvent[] }>(`/api/sessions/${id}/timeline`);
      timeline.value = res.events;
    } catch {
      timeline.value = [];
    }
  }

  function clear() {
    session.value = null;
    messages.value = [];
    timeline.value = [];
  }

  return { session, messages, timeline, loading, error, fetchSession, fetchTimeline, clear };
});
