<template>
  <div class="agent-input">
    <textarea
      ref="inputRef"
      v-model="text"
      class="agent-input__field"
      :placeholder="placeholder || 'Type a message...'"
      :disabled="disabled"
      rows="1"
      @keydown="onKeydown"
      @input="autoResize"
    ></textarea>
    <button
      class="agent-input__send"
      :disabled="disabled || !text.trim()"
      @click="handleSend"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M14 2L7 9M14 2L10 14L7 9M14 2L2 6L7 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue';

defineProps<{
  disabled: boolean;
  placeholder?: string;
}>();

const emit = defineEmits<{
  send: [text: string];
}>();

const text = ref('');
const inputRef = ref<HTMLTextAreaElement | null>(null);

function handleSend() {
  const trimmed = text.value.trim();
  if (!trimmed) return;
  emit('send', trimmed);
  text.value = '';
  nextTick(autoResize);
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
}

function autoResize() {
  const el = inputRef.value;
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}
</script>

<style lang="scss" scoped>
.agent-input {
  @include card;
  padding: $space-2 $space-3;
  display: flex;
  align-items: flex-end;
  gap: $space-2;
  flex-shrink: 0;

  &__field {
    flex: 1;
    padding: $space-2;
    background: transparent;
    border: none;
    color: var(--color-text-primary);
    font-size: $font-sm;
    font-family: inherit;
    line-height: 1.5;
    resize: none;
    min-height: 24px;
    max-height: 120px;

    &::placeholder {
      color: var(--color-text-tertiary);
    }

    &:focus {
      outline: none;
    }

    &:disabled {
      opacity: 0.5;
    }
  }

  &__send {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-accent-blue);
    color: var(--color-text-inverse);
    border: none;
    border-radius: $radius-md;
    cursor: pointer;
    @include transition(opacity);

    &:hover:not(:disabled) {
      opacity: 0.9;
    }

    &:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
  }
}
</style>
