<template>
  <div class="agent-page">
    <AgentStatusBar
      :session-state="store.sessionState"
      :model="store.currentModel"
      :permission-mode="store.currentPermissionMode"
      :total-cost="store.totalCost"
      :total-tokens="store.totalTokens"
      :connection-state="socket.connectionState.value"
      @interrupt="socket.interrupt"
      @set-model="socket.setModel"
      @set-permission-mode="socket.setPermissionMode"
      @disconnect="handleDisconnect"
    />

    <div v-if="!store.isConnected || store.sessionState === 'disconnected'" class="agent-page__setup">
      <AgentSetup
        :available-models="models"
        @start="handleStart"
        @resume="handleResume"
      />
      <AgentSessionList @resume="handleResume" />
    </div>

    <template v-else>
      <AgentChat :messages="store.messages" />

      <AgentInput
        :disabled="store.isExecuting || store.sessionState === 'waiting_for_approval'"
        :placeholder="inputPlaceholder"
        @send="socket.sendMessage"
      />
    </template>

    <AgentApprovalModal
      v-if="store.hasPendingApproval"
      :request="store.pendingPermissions[0]"
      @approve="socket.approvePermission"
      @deny="socket.denyPermission"
    />

    <div v-if="store.lastError" class="agent-page__error">
      {{ store.lastError }}
    </div>

    <div v-if="store.sessionResult" class="agent-page__result">
      <span>Session {{ store.sessionResult.subtype === 'success' ? 'completed' : 'ended' }}</span>
      <span>{{ store.sessionResult.numTurns }} turns</span>
      <span>{{ formatDuration(store.sessionResult.durationMs) }}</span>
      <span class="agent-page__result-cost">${{ store.sessionResult.totalCostUsd.toFixed(4) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { useAgentStore } from '../stores/agent';
import { useAgentSocket } from '../composables/useAgentSocket';
import { apiGet } from '../composables/useApi';
import AgentStatusBar from '../components/agent/AgentStatusBar.vue';
import AgentSetup from '../components/agent/AgentSetup.vue';
import AgentChat from '../components/agent/AgentChat.vue';
import AgentInput from '../components/agent/AgentInput.vue';
import AgentApprovalModal from '../components/agent/AgentApprovalModal.vue';
import AgentSessionList from '../components/agent/AgentSessionList.vue';

const store = useAgentStore();
const socket = useAgentSocket();

const models = computed(() => {
  if (store.availableModels.length > 0) return store.availableModels;
  return [
    { value: 'claude-sonnet-4-5-20250929', displayName: 'Claude Sonnet 4.5' },
    { value: 'claude-opus-4-6', displayName: 'Claude Opus 4.6' },
    { value: 'claude-haiku-4-5-20251001', displayName: 'Claude Haiku 4.5' },
  ];
});

const inputPlaceholder = computed(() => {
  if (store.sessionState === 'executing') return 'Agent is working...';
  if (store.sessionState === 'waiting_for_approval') return 'Waiting for approval...';
  return 'Type a message...';
});

function handleStart(config: { projectPath: string; model: string; permissionMode: 'default' | 'acceptEdits' | 'plan'; prompt: string }) {
  socket.connect();
  // Wait for connection, then start session
  const checkReady = setInterval(() => {
    if (socket.connectionState.value === 'connected') {
      clearInterval(checkReady);
      socket.startSession(config);
    }
  }, 100);
  // Timeout after 10s
  setTimeout(() => clearInterval(checkReady), 10_000);
}

function handleResume(sessionId: string, prompt?: string) {
  socket.connect();
  const checkReady = setInterval(() => {
    if (socket.connectionState.value === 'connected') {
      clearInterval(checkReady);
      socket.resumeSession(sessionId, prompt);
    }
  }, 100);
  setTimeout(() => clearInterval(checkReady), 10_000);
}

function handleDisconnect() {
  socket.disconnect();
}

function formatDuration(ms: number): string {
  if (!ms) return '-';
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

onMounted(async () => {
  try {
    const res = await apiGet<{ models: Array<{ value: string; displayName: string }> }>('/api/agent/models');
    store.handleModels({ type: 'models:list', models: res.models });
  } catch { /* ignore */ }
});

onUnmounted(() => {
  socket.disconnect();
});
</script>

<style lang="scss" scoped>
.agent-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: $space-2;

  &__setup {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: $space-4;
    padding: $space-4;
    overflow-y: auto;
    @include custom-scrollbar;
    align-content: start;

    @media (max-width: 900px) {
      grid-template-columns: 1fr;
    }
  }

  &__error {
    padding: $space-2 $space-4;
    background: rgba(248, 113, 113, 0.1);
    border: 1px solid rgba(248, 113, 113, 0.2);
    border-radius: $radius-md;
    color: var(--color-accent-red);
    font-size: $font-sm;
    flex-shrink: 0;
  }

  &__result {
    @include card;
    padding: $space-2 $space-4;
    display: flex;
    gap: $space-4;
    align-items: center;
    font-size: $font-sm;
    color: var(--color-text-secondary);
    flex-shrink: 0;
  }

  &__result-cost {
    font-weight: $font-weight-semibold;
    color: var(--color-accent-purple);
  }
}
</style>
