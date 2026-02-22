<template>
  <div class="terminal">
    <div class="terminal__bar">
      <div class="terminal__dots">
        <span class="terminal__dot terminal__dot--red"></span>
        <span class="terminal__dot terminal__dot--yellow"></span>
        <span class="terminal__dot terminal__dot--green"></span>
      </div>
      <span class="terminal__title">{{ title }}</span>
      <span v-if="metadata" class="terminal__metadata">{{ metadata }}</span>
    </div>
    <div ref="bodyRef" class="terminal__body" @scroll="onScroll">
      <div v-if="entries.length === 0" class="terminal__empty">
        Waiting for data...
      </div>
      <div v-for="(entry, i) in entries" :key="i" class="terminal__line">
        <span class="terminal__time">{{ entry.time }}</span>
        <span v-if="entry.badge" class="terminal__badge" :class="`terminal__badge--${entry.badge}`">
          {{ entry.badge.toUpperCase() }}
        </span>
        <span class="terminal__text" :class="{ 'terminal__text--dim': entry.dim }">
          {{ entry.text }}
        </span>
      </div>
      <div v-if="streaming" class="terminal__line terminal__line--streaming">
        <span class="terminal__cursor"></span>
        <span class="terminal__text terminal__text--dim">{{ streamingText }}</span>
      </div>
    </div>
    <button
      v-if="!isAtBottom"
      class="terminal__scroll-btn"
      @click="scrollToBottom"
    >
      Resume auto-scroll
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';

export interface TerminalEntry {
  time: string;
  badge?: 'user' | 'assistant' | 'tool' | 'system';
  text: string;
  dim?: boolean;
}

const props = defineProps<{
  title: string;
  entries: TerminalEntry[];
  metadata?: string;
  streaming?: boolean;
  streamingText?: string;
}>();

const bodyRef = ref<HTMLElement | null>(null);
const isAtBottom = ref(true);

function onScroll() {
  if (!bodyRef.value) return;
  const el = bodyRef.value;
  isAtBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
}

function scrollToBottom() {
  if (!bodyRef.value) return;
  bodyRef.value.scrollTop = bodyRef.value.scrollHeight;
  isAtBottom.value = true;
}

watch(() => props.entries.length, () => {
  if (isAtBottom.value) {
    nextTick(scrollToBottom);
  }
});
</script>

<style lang="scss" scoped>
.terminal {
  border-radius: $radius-lg;
  overflow: hidden;
  border: 1px solid var(--color-border-primary);
  display: flex;
  flex-direction: column;
  position: relative;

  &__bar {
    display: flex;
    align-items: center;
    gap: $space-3;
    padding: $space-2 $space-3;
    background: var(--color-bg-terminal-bar);
    border-bottom: 1px solid var(--color-border-primary);
    flex-shrink: 0;
  }

  &__dots {
    display: flex;
    gap: $space-1;
  }

  &__dot {
    width: 10px;
    height: 10px;
    border-radius: $radius-full;

    &--red { background: #ef4444; }
    &--yellow { background: #fbbf24; }
    &--green { background: #4ade80; }
  }

  &__title {
    font-family: 'JetBrains Mono', monospace;
    font-size: $font-xs;
    color: var(--color-text-secondary);
    flex: 1;
  }

  &__metadata {
    font-family: 'JetBrains Mono', monospace;
    font-size: $font-xs;
    color: var(--color-accent-cyan);
  }

  &__body {
    background: var(--color-bg-terminal);
    padding: $space-3;
    flex: 1;
    min-height: 200px;
    max-height: 400px;
    overflow-y: auto;
    @include custom-scrollbar;
  }

  &__empty {
    color: var(--color-text-tertiary);
    font-family: 'JetBrains Mono', monospace;
    font-size: $font-sm;
    text-align: center;
    padding: $space-8;
  }

  &__line {
    display: flex;
    align-items: baseline;
    gap: $space-2;
    padding: 2px 0;
    font-family: 'JetBrains Mono', monospace;
    font-size: $font-sm;
    line-height: 1.6;

    &--streaming {
      opacity: 0.7;
    }
  }

  &__time {
    color: var(--color-text-tertiary);
    flex-shrink: 0;
    font-size: $font-xs;
  }

  &__badge {
    padding: 1px $space-1;
    border-radius: $radius-sm;
    font-size: 10px;
    font-weight: $font-weight-bold;
    letter-spacing: 0.04em;
    flex-shrink: 0;

    &--user {
      color: var(--color-accent-blue);
      background: rgba(96, 165, 250, 0.2);
    }

    &--assistant {
      color: var(--color-accent-purple);
      background: rgba(167, 139, 250, 0.2);
    }

    &--tool {
      color: var(--color-accent-green);
      background: rgba(74, 222, 128, 0.2);
    }

    &--system {
      color: var(--color-text-tertiary);
      background: var(--color-bg-hover);
    }
  }

  &__text {
    color: var(--color-text-primary);
    word-break: break-word;

    &--dim {
      color: var(--color-text-secondary);
    }
  }

  &__cursor {
    display: inline-block;
    width: 2px;
    height: 14px;
    background: var(--color-accent-purple);
    animation: blink 1s infinite;
    flex-shrink: 0;
  }

  &__scroll-btn {
    position: absolute;
    bottom: $space-3;
    left: 50%;
    transform: translateX(-50%);
    padding: $space-1 $space-3;
    border-radius: $radius-full;
    background: var(--color-accent-blue);
    color: var(--color-text-inverse);
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    box-shadow: var(--shadow-md);
    @include transition(opacity);

    &:hover {
      opacity: 0.9;
    }
  }
}

@keyframes blink {
  50% { opacity: 0; }
}
</style>
