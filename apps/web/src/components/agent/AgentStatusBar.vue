<template>
  <div class="agent-status">
    <div class="agent-status__left">
      <div class="agent-status__connection" :class="`agent-status__connection--${connectionState}`">
        <span class="agent-status__dot"></span>
        {{ connectionState }}
      </div>
      <span v-if="sessionState !== 'disconnected'" class="agent-status__state">
        {{ stateLabel }}
      </span>
    </div>

    <div v-if="sessionState !== 'disconnected'" class="agent-status__center">
      <span class="agent-status__metric">{{ formatCost(totalCost) }}</span>
      <span class="agent-status__metric">{{ formatTokens(totalTokens) }} tokens</span>
    </div>

    <div class="agent-status__right">
      <select
        v-if="sessionState !== 'disconnected'"
        class="agent-status__select"
        :value="permissionMode"
        @change="$emit('set-permission-mode', ($event.target as HTMLSelectElement).value as 'default' | 'acceptEdits' | 'plan')"
      >
        <option value="default">Default</option>
        <option value="acceptEdits">Accept Edits</option>
        <option value="plan">Plan Mode</option>
      </select>

      <button
        v-if="sessionState === 'executing'"
        class="agent-status__btn agent-status__btn--interrupt"
        @click="$emit('interrupt')"
      >
        Interrupt
      </button>

      <button
        v-if="sessionState !== 'disconnected'"
        class="agent-status__btn agent-status__btn--disconnect"
        @click="$emit('disconnect')"
      >
        Disconnect
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AgentSessionState } from '@csi/shared-types';
import { computed } from 'vue';

const props = defineProps<{
  sessionState: AgentSessionState;
  model: string;
  permissionMode: string;
  totalCost: number;
  totalTokens: number;
  connectionState: string;
}>();

defineEmits<{
  interrupt: [];
  'set-model': [model: string];
  'set-permission-mode': [mode: 'default' | 'acceptEdits' | 'plan'];
  disconnect: [];
}>();

const stateLabel = computed(() => {
  const labels: Record<string, string> = {
    idle: 'Idle',
    executing: 'Executing...',
    waiting_for_input: 'Waiting for input',
    waiting_for_approval: 'Waiting for approval',
    error: 'Error',
    completed: 'Completed',
    disconnected: 'Disconnected',
  };
  return labels[props.sessionState] || props.sessionState;
});

function formatCost(usd: number): string {
  if (!usd) return '$0.00';
  return usd < 1 ? `$${usd.toFixed(4)}` : `$${usd.toFixed(2)}`;
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
</script>

<style lang="scss" scoped>
.agent-status {
  @include card;
  padding: $space-2 $space-4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $space-4;
  flex-shrink: 0;

  &__left {
    display: flex;
    align-items: center;
    gap: $space-3;
  }

  &__connection {
    display: flex;
    align-items: center;
    gap: $space-1;
    font-size: $font-xs;
    font-weight: $font-weight-medium;
    padding: $space-1 $space-2;
    border-radius: $radius-sm;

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
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  .agent-status__connection--connected &__dot {
    animation: pulse 2s ease-in-out infinite;
  }

  &__state {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    font-weight: $font-weight-medium;
  }

  &__center {
    display: flex;
    gap: $space-4;
  }

  &__metric {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    font-family: monospace;
  }

  &__right {
    display: flex;
    align-items: center;
    gap: $space-2;
  }

  &__select {
    padding: $space-1 $space-2;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-sm;
    color: var(--color-text-primary);
    font-size: $font-xs;
    cursor: pointer;
  }

  &__btn {
    padding: $space-1 $space-3;
    border: none;
    border-radius: $radius-sm;
    font-size: $font-xs;
    font-weight: $font-weight-medium;
    cursor: pointer;
    @include transition(background);

    &--interrupt {
      background: rgba(248, 113, 113, 0.15);
      color: var(--color-accent-red);

      &:hover {
        background: rgba(248, 113, 113, 0.25);
      }
    }

    &--disconnect {
      background: transparent;
      color: var(--color-text-tertiary);
      border: 1px solid var(--color-border-primary);

      &:hover {
        background: var(--color-bg-hover);
      }
    }
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
</style>
