<template>
  <div class="msg-bubble" :class="`msg-bubble--${message.role}`">
    <div class="msg-bubble__header">
      <span class="msg-bubble__role">{{ message.role === 'user' ? 'You' : 'Claude' }}</span>
      <span class="msg-bubble__time">{{ formatTime(message.timestamp) }}</span>
      <span v-if="message.model" class="msg-bubble__model">{{ shortModel(message.model) }}</span>
    </div>

    <div
      v-if="message.role === 'assistant' && message.content"
      class="msg-bubble__content msg-bubble__md"
      v-html="rendered"
    ></div>
    <div v-else class="msg-bubble__content">
      {{ message.content }}
    </div>

    <div v-if="message.isStreaming" class="msg-bubble__streaming">
      <span class="msg-bubble__cursor"></span>
    </div>

    <div v-if="message.toolCalls.length > 0" class="msg-bubble__tools">
      <AgentToolCard
        v-for="tc in message.toolCalls"
        :key="tc.toolUseId"
        :tool-call="tc"
        @toggle="tc.expanded = !tc.expanded"
      />
    </div>

    <div v-if="message.costUsd" class="msg-bubble__meta">
      <span>{{ message.inputTokens?.toLocaleString() }} in / {{ message.outputTokens?.toLocaleString() }} out</span>
      <span class="msg-bubble__cost">{{ formatCost(message.costUsd) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import AgentToolCard from './AgentToolCard.vue';
import { renderMarkdown } from '../../composables/useMarkdown';
import type { AgentChatMessage } from '../../stores/agent';

const props = defineProps<{
  message: AgentChatMessage;
}>();

const rendered = computed(() => {
  if (props.message.role === 'assistant' && props.message.content) {
    return renderMarkdown(props.message.content);
  }
  return '';
});

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

function shortModel(model: string): string {
  return model.replace(/claude-/i, '').replace(/-\d{8}$/, '').replace(/-/g, ' ');
}

function formatCost(usd: number): string {
  return usd < 1 ? `$${usd.toFixed(4)}` : `$${usd.toFixed(2)}`;
}
</script>

<style lang="scss" scoped>
.msg-bubble {
  padding: $space-3 $space-4;
  border-radius: $radius-lg;
  max-width: 85%;

  &--user {
    align-self: flex-end;
    background: rgba(96, 165, 250, 0.1);
    border: 1px solid rgba(96, 165, 250, 0.15);
  }

  &--assistant {
    align-self: flex-start;
    background: rgba(167, 139, 250, 0.06);
    border: 1px solid rgba(167, 139, 250, 0.1);
  }

  &--system {
    align-self: center;
    background: var(--color-bg-tertiary);
    font-size: $font-xs;
    color: var(--color-text-tertiary);
  }

  &__header {
    display: flex;
    align-items: center;
    gap: $space-2;
    margin-bottom: $space-1;
  }

  &__role {
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    color: var(--color-text-secondary);
  }

  &__time {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    font-family: monospace;
  }

  &__model {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    padding: 1px $space-1;
    border-radius: $radius-sm;
    background: rgba(167, 139, 250, 0.1);
  }

  &__content {
    font-size: $font-sm;
    color: var(--color-text-primary);
    line-height: 1.6;
    word-break: break-word;
  }

  // Markdown styles
  &__md {
    :deep(h1), :deep(h2), :deep(h3) {
      font-weight: $font-weight-semibold;
      color: var(--color-text-primary);
      margin: $space-2 0 $space-1;
    }

    :deep(h1) { font-size: $font-lg; }
    :deep(h2) { font-size: $font-md; }
    :deep(h3) { font-size: $font-sm; }

    :deep(p) { margin: $space-1 0; }

    :deep(code) {
      padding: 1px $space-1;
      background: rgba(255, 255, 255, 0.06);
      border-radius: $radius-sm;
      font-size: 0.85em;
    }

    :deep(pre) {
      background: rgba(0, 0, 0, 0.2);
      padding: $space-3;
      border-radius: $radius-md;
      overflow-x: auto;
      margin: $space-2 0;

      code {
        padding: 0;
        background: none;
      }
    }

    :deep(ul), :deep(ol) {
      padding-left: $space-5;
      margin: $space-1 0;
    }

    :deep(a) {
      color: var(--color-accent-blue);
      text-decoration: none;

      &:hover { text-decoration: underline; }
    }
  }

  &__streaming {
    display: inline-block;
  }

  &__cursor {
    display: inline-block;
    width: 2px;
    height: 14px;
    background: var(--color-accent-purple);
    animation: blink 1s step-end infinite;
    vertical-align: text-bottom;
  }

  &__tools {
    display: flex;
    flex-direction: column;
    gap: $space-2;
    margin-top: $space-2;
  }

  &__meta {
    display: flex;
    gap: $space-3;
    margin-top: $space-2;
    font-size: $font-xs;
    color: var(--color-text-tertiary);
  }

  &__cost {
    font-weight: $font-weight-semibold;
    color: var(--color-accent-purple);
  }
}

@keyframes blink {
  50% { opacity: 0; }
}
</style>
