<template>
  <div class="tool-card" :class="`tool-card--${toolCall.status}`">
    <button class="tool-card__header" @click="$emit('toggle')">
      <span class="tool-card__status">
        <span v-if="toolCall.status === 'running'" class="tool-card__spinner"></span>
        <span v-else-if="toolCall.status === 'complete'" class="tool-card__check">&#10003;</span>
        <span v-else-if="toolCall.status === 'error'" class="tool-card__x">&#10007;</span>
        <span v-else class="tool-card__pending">&#9679;</span>
      </span>
      <span class="tool-card__name">{{ toolCall.toolName }}</span>
      <span class="tool-card__chevron" :class="{ 'tool-card__chevron--open': toolCall.expanded }">&#9656;</span>
    </button>

    <div v-if="toolCall.expanded" class="tool-card__body">
      <div class="tool-card__section">
        <span class="tool-card__section-label">Input</span>
        <pre class="tool-card__code">{{ formatJson(toolCall.input) }}</pre>
      </div>
      <div v-if="toolCall.output !== undefined" class="tool-card__section">
        <span class="tool-card__section-label">Output</span>
        <pre class="tool-card__code" :class="{ 'tool-card__code--error': toolCall.isError }">{{ formatOutput(toolCall.output) }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AgentToolCall } from '../../stores/agent';

defineProps<{
  toolCall: AgentToolCall;
}>();

defineEmits<{
  toggle: [];
}>();

function formatJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function formatOutput(value: unknown): string {
  if (typeof value === 'string') return value.slice(0, 2000);
  return formatJson(value).slice(0, 2000);
}
</script>

<style lang="scss" scoped>
.tool-card {
  border: 1px solid var(--color-border-primary);
  border-radius: $radius-md;
  overflow: hidden;

  &--running {
    border-color: rgba(96, 165, 250, 0.3);
  }

  &--complete {
    border-color: rgba(74, 222, 128, 0.3);
  }

  &--error {
    border-color: rgba(248, 113, 113, 0.3);
  }

  &__header {
    width: 100%;
    display: flex;
    align-items: center;
    gap: $space-2;
    padding: $space-2 $space-3;
    background: rgba(255, 255, 255, 0.02);
    border: none;
    color: var(--color-text-secondary);
    font-size: $font-xs;
    cursor: pointer;
    @include transition(background);

    &:hover {
      background: rgba(255, 255, 255, 0.04);
    }
  }

  &__status {
    flex-shrink: 0;
    width: 16px;
    text-align: center;
  }

  &__spinner {
    display: inline-block;
    width: 10px;
    height: 10px;
    border: 1.5px solid rgba(96, 165, 250, 0.3);
    border-top-color: var(--color-accent-blue);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  &__check {
    color: var(--color-accent-green);
    font-size: $font-xs;
  }

  &__x {
    color: var(--color-accent-red);
    font-size: $font-xs;
  }

  &__pending {
    color: var(--color-text-tertiary);
    font-size: 6px;
  }

  &__name {
    font-weight: $font-weight-medium;
    color: var(--color-text-primary);
  }

  &__chevron {
    margin-left: auto;
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    @include transition(transform);

    &--open {
      transform: rotate(90deg);
    }
  }

  &__body {
    padding: $space-2 $space-3;
    border-top: 1px solid var(--color-border-primary);
    display: flex;
    flex-direction: column;
    gap: $space-2;
  }

  &__section-label {
    font-size: $font-xs;
    font-weight: $font-weight-medium;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  &__code {
    background: rgba(0, 0, 0, 0.2);
    padding: $space-2;
    border-radius: $radius-sm;
    font-size: $font-xs;
    font-family: monospace;
    color: var(--color-text-secondary);
    max-height: 200px;
    overflow: auto;
    @include custom-scrollbar;
    white-space: pre-wrap;
    word-break: break-word;

    &--error {
      color: var(--color-accent-red);
    }
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
