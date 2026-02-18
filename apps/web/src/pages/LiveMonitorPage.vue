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
      <TaskProgress :tasks="tasks" />
    </div>

    <LiveMessageFeed :messages="feedMessages" />

    <div v-if="sse.state.value === 'disconnected'" class="live-monitor__offline">
      <p>Connection lost. Reconnecting...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue';
import { useSSE } from '../composables/useSSE';
import { useLiveStore } from '../stores/live';
import SessionPicker from '../components/live/SessionPicker.vue';
import LiveKpiBar from '../components/live/LiveKpiBar.vue';
import TaskProgress from '../components/live/TaskProgress.vue';
import LiveMessageFeed from '../components/live/LiveMessageFeed.vue';

const liveStore = useLiveStore();
const sse = useSSE('/api/live');

const selectedSession = ref<string | null>(null);

const kpi = reactive({
  messageCount: 0,
  tokensIn: 0,
  tokensOut: 0,
  costUsd: 0,
  toolCalls: 0,
});

interface Task {
  content: string;
  status: 'pending' | 'in_progress' | 'completed';
}

const tasks = ref<Task[]>([]);

interface FeedMessage {
  time: string;
  type: string;
  preview: string;
}

const feedMessages = ref<FeedMessage[]>([]);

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
    const d = data as { type: string; content?: string; model?: string; inputTokens?: number; outputTokens?: number; costUsd?: number };
    kpi.messageCount++;
    kpi.tokensIn += d.inputTokens || 0;
    kpi.tokensOut += d.outputTokens || 0;
    kpi.costUsd += d.costUsd || 0;
    if (d.type === 'tool_use' || d.type === 'tool_result') kpi.toolCalls++;

    feedMessages.value.push({
      time: formatTime(),
      type: d.type,
      preview: d.content?.slice(0, 120) || `[${d.type}]`,
    });

    // Keep last 200 messages
    if (feedMessages.value.length > 200) {
      feedMessages.value = feedMessages.value.slice(-200);
    }
  });

  sse.on('todos:updated', (data: unknown) => {
    tasks.value = data as Task[];
  });

  sse.on('stats:tick', (data: unknown) => {
    const d = data as { messageCount?: number; tokensIn?: number; tokensOut?: number; costUsd?: number; toolCalls?: number };
    if (d.messageCount !== undefined) kpi.messageCount = d.messageCount;
    if (d.tokensIn !== undefined) kpi.tokensIn = d.tokensIn;
    if (d.tokensOut !== undefined) kpi.tokensOut = d.tokensOut;
    if (d.costUsd !== undefined) kpi.costUsd = d.costUsd;
    if (d.toolCalls !== undefined) kpi.toolCalls = d.toolCalls;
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
    grid-template-columns: 1fr;
    gap: $space-4;

    @include tablet {
      grid-template-columns: 1fr 1fr;
    }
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
