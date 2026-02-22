<template>
  <span class="info-tip" @mouseenter="show = true" @mouseleave="show = false">
    <span class="info-tip__icon">i</span>
    <Transition name="info-tip-fade">
      <span v-if="show" class="info-tip__popup" :class="`info-tip__popup--${position}`">
        {{ text }}
      </span>
    </Transition>
  </span>
</template>

<script setup lang="ts">
import { ref } from 'vue';

defineProps<{
  text: string;
  position?: 'bottom' | 'top' | 'left' | 'right';
}>();

const show = ref(false);
</script>

<style lang="scss" scoped>
.info-tip {
  position: relative;
  display: inline-flex;
  align-items: center;
  cursor: help;
  margin-left: 4px;
  vertical-align: middle;

  &__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 15px;
    height: 15px;
    border-radius: 50%;
    border: 1.5px solid var(--color-text-tertiary);
    color: var(--color-text-tertiary);
    font-size: 10px;
    font-style: italic;
    font-weight: $font-weight-semibold;
    line-height: 1;
    @include transition(border-color, color);
    flex-shrink: 0;

    .info-tip:hover & {
      border-color: var(--color-accent-blue);
      color: var(--color-accent-blue);
    }
  }

  &__popup {
    position: absolute;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border-secondary);
    border-radius: $radius-md;
    padding: $space-2 $space-3;
    font-size: $font-xs;
    font-style: normal;
    font-weight: $font-weight-normal;
    color: var(--color-text-secondary);
    line-height: 1.5;
    width: 260px;
    z-index: $z-tooltip;
    box-shadow: var(--shadow-md);
    pointer-events: none;
    white-space: normal;

    &--bottom,
    & {
      top: calc(100% + 8px);
      left: 50%;
      transform: translateX(-50%);
    }

    &--top {
      bottom: calc(100% + 8px);
      top: auto;
      left: 50%;
      transform: translateX(-50%);
    }

    &--left {
      right: calc(100% + 8px);
      top: 50%;
      left: auto;
      transform: translateY(-50%);
    }

    &--right {
      left: calc(100% + 8px);
      top: 50%;
      transform: translateY(-50%);
    }
  }
}

.info-tip-fade-enter-active,
.info-tip-fade-leave-active {
  transition: opacity 150ms ease;
}

.info-tip-fade-enter-from,
.info-tip-fade-leave-to {
  opacity: 0;
}
</style>
