import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

interface LiveSession {
  sessionId: string;
  projectPath: string;
  state: 'active' | 'idle' | 'ended';
  messageCount: number;
  tokenCount: number;
  costUsd: number;
}

export const useLiveStore = defineStore('live', () => {
  const sessions = ref<LiveSession[]>([]);
  const connected = ref(false);

  const activeSessions = computed(() => sessions.value.filter((s) => s.state === 'active'));
  const totalLiveCost = computed(() => sessions.value.reduce((sum, s) => sum + s.costUsd, 0));

  function updateSession(data: LiveSession) {
    const idx = sessions.value.findIndex((s) => s.sessionId === data.sessionId);
    if (idx >= 0) {
      sessions.value[idx] = data;
    } else {
      sessions.value.push(data);
    }
  }

  function removeSession(sessionId: string) {
    sessions.value = sessions.value.filter((s) => s.sessionId !== sessionId);
  }

  return { sessions, connected, activeSessions, totalLiveCost, updateSession, removeSession };
});
