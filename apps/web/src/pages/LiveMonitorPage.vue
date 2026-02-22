<template>
  <div class="live-monitor">
    <div class="live-monitor__header">
      <h2 class="live-monitor__title">Live Monitor</h2>
      <div class="live-monitor__connection" :class="`live-monitor__connection--${sse.state.value}`">
        <span class="live-monitor__dot"></span>
        {{ sse.state.value }}
      </div>
    </div>

    <SessionPicker
      :sessions="liveStore.sessions"
      :selected="selectedSession"
      @select="selectedSession = $event"
    />

    <LiveKpiBar
      :message-count="kpi.messageCount"
      :tokens-in="kpi.tokensIn"
      :tokens-out="kpi.tokensOut"
      :cost-usd="kpi.costUsd"
      :tool-calls="kpi.toolCalls"
    />

    <div class="live-monitor__panels">
      <div class="live-monitor__left">
        <TaskProgress :tasks="tasks" />
      </div>
      <div class="live-monitor__right">
        <TerminalPanel
          :title="terminalTitle"
          :entries="terminalEntries"
          :metadata="latencyText"
        />
      </div>
    </div>

    <div v-if="sse.state.value === 'disconnected'" class="live-monitor__offline">
      <p>Connection lost. Reconnecting...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import { useSSE } from '../composables/useSSE';
import { useLiveStore } from '../stores/live';
import SessionPicker from '../components/live/SessionPicker.vue';
import LiveKpiBar from '../components/live/LiveKpiBar.vue';
import TaskProgress from '../components/live/TaskProgress.vue';
import TerminalPanel from '../components/TerminalPanel.vue';
import type { TerminalEntry } from '../components/TerminalPanel.vue';

const liveStore = useLiveStore();
const sse = useSSE('/api/live');

const selectedSession = ref<string | null>(null);

// --- Per-session KPIs ---
interface SessionKpi {
  messageCount: number;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  toolCalls: number;
}

const sessionKpis = reactive(new Map<string, SessionKpi>());

function getSessionKpi(sessionId: string): SessionKpi {
  let entry = sessionKpis.get(sessionId);
  if (!entry) {
    entry = { messageCount: 0, tokensIn: 0, tokensOut: 0, costUsd: 0, toolCalls: 0 };
    sessionKpis.set(sessionId, entry);
  }
  return entry;
}

const kpi = computed(() => {
  const sid = selectedSession.value;
  if (sid) {
    const s = sessionKpis.get(sid);
    if (s) return s;
  }
  return { messageCount: 0, tokensIn: 0, tokensOut: 0, costUsd: 0, toolCalls: 0 };
});

// --- Per-session tasks ---
interface Task {
  content: string;
  status: 'pending' | 'in_progress' | 'completed';
}

const sessionTasks = reactive(new Map<string, Task[]>());

const tasks = computed(() => {
  const sid = selectedSession.value;
  if (sid) return sessionTasks.get(sid) ?? [];
  return [];
});

// --- Per-session feed messages ---
interface FeedMessage {
  sessionId: string;
  time: string;
  type: string;
  preview: string;
}

const feedMessages = ref<FeedMessage[]>([]);

const terminalTitle = computed(() => {
  const session = selectedSession.value || 'SESSION';
  return `${session.slice(0, 12)}_TERMINAL.log`;
});

const latencyText = computed(() => '');

const terminalEntries = computed((): TerminalEntry[] => {
  const sid = selectedSession.value;
  return feedMessages.value
    .filter(msg => !sid || msg.sessionId === sid)
    .map(msg => ({
      time: msg.time,
      badge: msg.type === 'human' ? 'user' as const
        : msg.type === 'assistant' ? 'assistant' as const
        : msg.type === 'tool_use' || msg.type === 'tool_result' ? 'tool' as const
        : 'system' as const,
      text: msg.preview,
    }));
});

function formatTime() {
  return new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

onMounted(() => {
  sse.connect();

  sse.on('connected', () => {
    liveStore.connected = true;
  });

  sse.on('session:active', (data: unknown) => {
    const d = data as { sessionId: string; projectPath: string; messageCount: number; tokenCount: number; costUsd: number };
    liveStore.updateSession({ ...d, state: 'active' });
    if (!selectedSession.value) selectedSession.value = d.sessionId;
  });

  sse.on('session:idle', (data: unknown) => {
    const d = data as { sessionId: string; projectPath: string; messageCount: number; tokenCount: number; costUsd: number };
    liveStore.updateSession({ ...d, state: 'idle' });
  });

  sse.on('session:ended', (data: unknown) => {
    const d = data as { sessionId: string };
    liveStore.removeSession(d.sessionId);
  });

  sse.on('message:new', (data: unknown) => {
    const d = data as { sessionId?: string; type: string; content?: string; model?: string; inputTokens?: number; outputTokens?: number; costUsd?: number };
    const sid = d.sessionId ?? 'unknown';
    const sk = getSessionKpi(sid);
    sk.messageCount++;
    sk.tokensIn += d.inputTokens || 0;
    sk.tokensOut += d.outputTokens || 0;
    sk.costUsd += d.costUsd || 0;
    if (d.type === 'tool_use' || d.type === 'tool_result') sk.toolCalls++;

    feedMessages.value.push({
      sessionId: sid,
      time: formatTime(),
      type: d.type,
      preview: d.content?.slice(0, 120) || `[${d.type}]`,
    });

    // Keep last 500 messages (across all sessions)
    if (feedMessages.value.length > 500) {
      feedMessages.value = feedMessages.value.slice(-500);
    }
  });

  sse.on('todos:updated', (data: unknown) => {
    const d = data as { sessionId?: string; todos?: Task[] } | Task[];
    if (Array.isArray(d)) {
      // Legacy format (no sessionId) — assign to selected session
      if (selectedSession.value) sessionTasks.set(selectedSession.value, d);
    } else if (d.sessionId && d.todos) {
      sessionTasks.set(d.sessionId, d.todos);
    }
  });

  sse.on('stats:tick', (data: unknown) => {
    const d = data as { sessionId?: string; messageCount?: number; tokensIn?: number; tokensOut?: number; costUsd?: number; toolCalls?: number };
    const sid = d.sessionId;
    if (!sid) return;
    const sk = getSessionKpi(sid);
    if (d.messageCount !== undefined) sk.messageCount = d.messageCount;
    if (d.tokensIn !== undefined) sk.tokensIn = d.tokensIn;
    if (d.tokensOut !== undefined) sk.tokensOut = d.tokensOut;
    if (d.costUsd !== undefined) sk.costUsd = d.costUsd;
    if (d.toolCalls !== undefined) sk.toolCalls = d.toolCalls;
  });
});

onUnmounted(() => {
  sse.disconnect();
  liveStore.connected = false;
});
</script>

<style lang="scss" scoped>
.live-monitor {
  display: flex;
  flex-direction: column;
  gap: $space-4;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    font-size: $font-xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
  }

  &__connection {
    display: flex;
    align-items: center;
    gap: $space-2;
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    padding: $space-1 $space-3;
    border-radius: $radius-md;

    &--connected {
      color: #4ade80;
      background: rgba(74, 222, 128, 0.1);
    }

    &--connecting {
      color: #fb923c;
      background: rgba(251, 146, 60, 0.1);
    }

    &--disconnected {
      color: var(--color-text-tertiary);
      background: var(--color-bg-tertiary);
    }
  }

  &__dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  .live-monitor__connection--connected &__dot {
    animation: pulse 2s ease-in-out infinite;
  }

  &__panels {
    display: grid;
    grid-template-columns: 320px 1fr;
    gap: $space-4;
    flex: 1;
    min-height: 0;

    @include mobile {
      grid-template-columns: 1fr;
    }
  }

  &__left {
    display: flex;
    flex-direction: column;
    gap: $space-3;
    min-height: 0;
  }

  &__right {
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  &__offline {
    @include card;
    padding: $space-4;
    text-align: center;
    color: var(--color-text-tertiary);
    font-size: $font-sm;
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
</style>
