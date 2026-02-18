<template>
  <div class="live-feed">
    <div class="live-feed__header">
      <h3 class="live-feed__title">Message Feed</h3>
      <button
        v-if="!autoScroll"
        class="live-feed__resume"
        @click="resumeAutoScroll"
      >
        Resume auto-scroll
      </button>
    </div>
    <div
      ref="feedRef"
      class="live-feed__list"
      @scroll="onScroll"
    >
      <div
        v-for="(msg, i) in messages"
        :key="i"
        class="live-feed__item"
      >
        <span class="live-feed__time">{{ msg.time }}</span>
        <span class="live-feed__badge" :class="`live-feed__badge--${msg.type}`">
          {{ msg.type }}
        </span>
        <span class="live-feed__text">{{ msg.preview }}</span>
      </div>
      <div v-if="messages.length === 0" class="live-feed__empty">
        Waiting for messages...
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';

interface FeedMessage {
  time: string;
  type: string;
  preview: string;
}

const props = defineProps<{ messages: FeedMessage[] }>();

const feedRef = ref<HTMLElement | null>(null);
const autoScroll = ref(true);

function onScroll() {
  if (!feedRef.value) return;
  const { scrollTop, scrollHeight, clientHeight } = feedRef.value;
  autoScroll.value = scrollHeight - scrollTop - clientHeight < 40;
}

function resumeAutoScroll() {
  autoScroll.value = true;
  scrollToBottom();
}

function scrollToBottom() {
  nextTick(() => {
    if (feedRef.value) {
      feedRef.value.scrollTop = feedRef.value.scrollHeight;
    }
  });
}

watch(() => props.messages.length, () => {
  if (autoScroll.value) scrollToBottom();
});
</script>

<style lang="scss" scoped>
.live-feed {
  @include card;
  padding: $space-4;
  display: flex;
  flex-direction: column;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: $space-3;
  }

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
  }

  &__resume {
    padding: $space-1 $space-2;
    background: var(--color-accent-blue);
    color: var(--color-text-inverse);
    border: none;
    border-radius: $radius-sm;
    font-size: $font-xs;
    cursor: pointer;
  }

  &__list {
    max-height: 350px;
    overflow-y: auto;
    @include custom-scrollbar;
    display: flex;
    flex-direction: column;
    gap: $space-1;
  }

  &__item {
    display: flex;
    align-items: baseline;
    gap: $space-2;
    padding: $space-1 0;
    font-size: $font-sm;
    border-bottom: 1px solid var(--color-border-primary);
  }

  &__time {
    flex-shrink: 0;
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    font-family: monospace;
  }

  &__badge {
    flex-shrink: 0;
    padding: 1px $space-1;
    border-radius: $radius-sm;
    font-size: $font-xs;
    font-weight: $font-weight-medium;

    &--human {
      background: rgba(96, 165, 250, 0.15);
      color: #60a5fa;
    }

    &--assistant {
      background: rgba(167, 139, 250, 0.15);
      color: #a78bfa;
    }

    &--tool_use, &--tool_result {
      background: rgba(74, 222, 128, 0.15);
      color: #4ade80;
    }
  }

  &__text {
    color: var(--color-text-secondary);
    @include truncate;
  }

  &__empty {
    text-align: center;
    padding: $space-6;
    color: var(--color-text-tertiary);
    font-size: $font-sm;
  }
}
</style>
