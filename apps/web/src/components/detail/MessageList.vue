<template>
  <div class="message-list" ref="containerRef">
    <div
      v-for="(msg, idx) in messages"
      :key="(msg.id as string) ?? idx"
      class="message-list__item"
      :class="[`message-list__item--${msg.type}`]"
    >
      <div class="message-list__icon">
        <span v-if="msg.type === 'user' || msg.type === 'human'">&#x1F464;</span>
        <span v-else-if="msg.type === 'assistant'">&#x1F916;</span>
        <span v-else-if="msg.type === 'tool_use'">&#x1F527;</span>
        <span v-else-if="msg.type === 'tool_result'">&#x1F4CB;</span>
        <span v-else>&#x1F4AC;</span>
      </div>
      <div class="message-list__body">
        <div class="message-list__header">
          <span class="message-list__type">{{ msg.type }}</span>
          <span v-if="msg.model" class="message-list__model">{{ msg.model }}</span>
          <span v-if="msg.toolName" class="message-list__tool">{{ msg.toolName }}</span>
          <span class="message-list__time">{{ formatTime(msg.timestamp as string) }}</span>
          <span v-if="msg.inputTokens || msg.outputTokens" class="message-list__tokens">
            {{ formatTokens(msg.inputTokens as number) }}&darr; {{ formatTokens(msg.outputTokens as number) }}&uarr;
          </span>
          <span v-if="msg.costUsd" class="message-list__cost">${{ (msg.costUsd as number).toFixed(4) }}</span>
          <span v-if="msg.isError" class="message-list__error-badge">Error</span>
        </div>
        <div
          class="message-list__content"
          :class="{ 'message-list__content--expanded': expanded.has(idx) }"
          @click="toggleExpand(idx)"
        >
          {{ getPreview(msg, idx) }}
        </div>
      </div>
    </div>
    <div v-if="messages.length === 0" class="message-list__empty">
      No messages in this session
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

defineProps<{
  messages: Array<Record<string, unknown>>;
}>();

const containerRef = ref<HTMLElement | null>(null);
const expanded = ref(new Set<number>());

function toggleExpand(idx: number) {
  if (expanded.value.has(idx)) {
    expanded.value.delete(idx);
  } else {
    expanded.value.add(idx);
  }
}

function getPreview(msg: Record<string, unknown>, idx: number) {
  const content = (msg.contentPreview as string) || (msg.content as string) || (msg.text as string) || '';
  if (expanded.value.has(idx)) return content;
  return content.length > 200 ? content.slice(0, 200) + '\u2026' : content;
}

function formatTime(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatTokens(n: number): string {
  if (!n) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
</script>

<style lang="scss" scoped>
.message-list {
  display: flex;
  flex-direction: column;
  gap: $space-2;
  max-height: calc(100vh - 380px);
  overflow-y: auto;
  @include custom-scrollbar;

  &__item {
    display: flex;
    gap: $space-3;
    padding: $space-3;
    border-radius: $radius-md;
    @include transition(background);

    &--human, &--user {
      background: rgba(96, 165, 250, 0.05);
    }

    &--assistant {
      background: rgba(167, 139, 250, 0.05);
    }

    &--tool_use, &--tool_result {
      background: rgba(74, 222, 128, 0.05);
    }
  }

  &__icon {
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: $font-base;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: $space-2;
    margin-bottom: $space-1;
  }

  &__type {
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    text-transform: capitalize;
  }

  &__model, &__tool {
    font-size: $font-xs;
    padding: 1px $space-1;
    border-radius: $radius-sm;
    background: var(--color-bg-tertiary);
    color: var(--color-text-secondary);
  }

  &__time {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
  }

  &__tokens {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    font-family: monospace;
  }

  &__cost {
    font-size: $font-xs;
    color: var(--color-accent-purple);
    font-weight: $font-weight-medium;
  }

  &__error-badge {
    font-size: $font-xs;
    padding: 1px $space-1;
    border-radius: $radius-sm;
    background: rgba(248, 113, 113, 0.15);
    color: var(--color-error);
    font-weight: $font-weight-medium;
  }

  &__content {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
    cursor: pointer;

    &--expanded {
      max-height: none;
    }

    &:not(&--expanded) {
      max-height: 80px;
      overflow: hidden;
    }
  }

  &__empty {
    text-align: center;
    padding: $space-8;
    color: var(--color-text-tertiary);
  }
}
</style>
