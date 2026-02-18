<template>
  <div v-if="event" class="timeline-tooltip">
    <div class="timeline-tooltip__header">
      <span
        class="timeline-tooltip__type"
        :class="`timeline-tooltip__type--${event.type}`"
      >
        {{ event.type }}
      </span>
      <button class="timeline-tooltip__close" @click="$emit('close')">
        &times;
      </button>
    </div>
    <h4 class="timeline-tooltip__label">{{ event.label }}</h4>
    <dl class="timeline-tooltip__details">
      <template v-if="event.toolName">
        <dt>Tool</dt>
        <dd>{{ event.toolName }}</dd>
      </template>
      <dt>Duration</dt>
      <dd>{{ formatDuration(event.durationMs) }}</dd>
      <template v-if="event.model">
        <dt>Model</dt>
        <dd>{{ event.model }}</dd>
      </template>
      <template v-if="event.tokens">
        <dt>Tokens</dt>
        <dd>{{ event.tokens.toLocaleString() }}</dd>
      </template>
      <dt>Start</dt>
      <dd>{{ formatTime(event.startTime) }}</dd>
      <template v-if="event.endTime">
        <dt>End</dt>
        <dd>{{ formatTime(event.endTime) }}</dd>
      </template>
    </dl>
    <div v-if="event.isError" class="timeline-tooltip__error">
      Error occurred
    </div>
  </div>
</template>

<script setup lang="ts">
import type { TimelineEvent } from './useTimelineChart';

defineProps<{
  event: TimelineEvent | null;
}>();

defineEmits<{
  close: [];
}>();

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
</script>

<style lang="scss" scoped>
.timeline-tooltip {
  @include card;
  position: absolute;
  z-index: $z-tooltip;
  padding: $space-3;
  min-width: 220px;
  max-width: 320px;
  pointer-events: auto;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: $space-2;
  }

  &__type {
    display: inline-block;
    padding: 2px $space-2;
    border-radius: $radius-sm;
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    background: var(--color-bg-active);
    color: var(--color-text-secondary);

    &--human {
      background: rgba(96, 165, 250, 0.15);
      color: #60a5fa;
    }

    &--assistant {
      background: rgba(167, 139, 250, 0.15);
      color: #a78bfa;
    }

    &--tool_use,
    &--tool_result {
      background: rgba(74, 222, 128, 0.15);
      color: #4ade80;
    }

    &--error {
      background: rgba(248, 113, 113, 0.15);
      color: #f87171;
    }
  }

  &__close {
    background: none;
    border: none;
    color: var(--color-text-tertiary);
    font-size: $font-lg;
    cursor: pointer;
    padding: 0 $space-1;
    line-height: 1;
    @include transition(color);

    &:hover {
      color: var(--color-text-primary);
    }
  }

  &__label {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-2;
    @include truncate;
  }

  &__details {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: $space-1 $space-3;
    font-size: $font-xs;

    dt {
      color: var(--color-text-tertiary);
      font-weight: $font-weight-medium;
    }

    dd {
      color: var(--color-text-secondary);
      margin: 0;
      @include truncate;
    }
  }

  &__error {
    margin-top: $space-2;
    padding: $space-1 $space-2;
    background: rgba(248, 113, 113, 0.1);
    border-radius: $radius-sm;
    color: var(--color-error);
    font-size: $font-xs;
    font-weight: $font-weight-medium;
  }
}
</style>
