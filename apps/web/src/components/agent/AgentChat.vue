<template>
  <div class="agent-chat">
    <div
      ref="chatRef"
      class="agent-chat__messages"
      @scroll="onScroll"
    >
      <div v-if="messages.length === 0" class="agent-chat__empty">
        Waiting for messages...
      </div>

      <AgentMessageBubble
        v-for="msg in messages"
        :key="msg.id"
        :message="msg"
      />
    </div>

    <button
      v-if="!autoScroll && messages.length > 0"
      class="agent-chat__scroll-btn"
      @click="resumeAutoScroll"
    >
      Jump to latest
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import AgentMessageBubble from './AgentMessageBubble.vue';
import type { AgentChatMessage } from '../../stores/agent';

const props = defineProps<{
  messages: AgentChatMessage[];
}>();

const chatRef = ref<HTMLElement | null>(null);
const autoScroll = ref(true);

function onScroll() {
  if (!chatRef.value) return;
  const { scrollTop, scrollHeight, clientHeight } = chatRef.value;
  autoScroll.value = scrollHeight - scrollTop - clientHeight < 60;
}

function resumeAutoScroll() {
  autoScroll.value = true;
  scrollToBottom();
}

function scrollToBottom() {
  nextTick(() => {
    if (chatRef.value) {
      chatRef.value.scrollTop = chatRef.value.scrollHeight;
    }
  });
}

// Watch for new messages AND streaming text updates
watch(
  () => [props.messages.length, props.messages[props.messages.length - 1]?.content],
  () => {
    if (autoScroll.value) scrollToBottom();
  },
);
</script>

<style lang="scss" scoped>
.agent-chat {
  flex: 1;
  min-height: 0;
  position: relative;
  display: flex;
  flex-direction: column;

  &__messages {
    flex: 1;
    overflow-y: auto;
    @include custom-scrollbar;
    padding: $space-4;
    display: flex;
    flex-direction: column;
    gap: $space-3;
  }

  &__empty {
    text-align: center;
    padding: $space-8;
    color: var(--color-text-tertiary);
    font-size: $font-sm;
  }

  &__scroll-btn {
    position: absolute;
    bottom: $space-2;
    left: 50%;
    transform: translateX(-50%);
    padding: $space-1 $space-4;
    background: var(--color-accent-blue);
    color: var(--color-text-inverse);
    border: none;
    border-radius: $radius-full;
    font-size: $font-xs;
    font-weight: $font-weight-medium;
    cursor: pointer;
    z-index: 10;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  }
}
</style>
