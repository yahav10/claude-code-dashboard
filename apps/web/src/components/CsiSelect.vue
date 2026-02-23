<template>
  <div
    ref="wrapper"
    class="csi-select"
    :class="{ 'csi-select--open': open, 'csi-select--sm': size === 'sm' }"
  >
    <button
      type="button"
      class="csi-select__trigger"
      @click="open = !open"
      @keydown.escape="open = false"
      @keydown.enter.prevent="open = !open"
      @keydown.space.prevent="open = !open"
      @keydown.down.prevent="openAndFocusFirst"
    >
      <span class="csi-select__value">{{ selectedLabel }}</span>
      <ChevronDown :size="size === 'sm' ? 12 : 14" class="csi-select__chevron" />
    </button>

    <Transition name="csi-select-dropdown">
      <div v-if="open" class="csi-select__dropdown">
        <button
          v-for="(opt, i) in options"
          :key="opt.value"
          ref="optionRefs"
          type="button"
          class="csi-select__option"
          :class="{ 'csi-select__option--active': opt.value === modelValue }"
          @click="select(opt.value)"
          @keydown.escape="open = false"
          @keydown.down.prevent="focusOption(i + 1)"
          @keydown.up.prevent="focusOption(i - 1)"
          @keydown.enter.prevent="select(opt.value)"
        >
          <Check v-if="opt.value === modelValue" :size="14" class="csi-select__check" />
          <span :class="{ 'csi-select__option-label--has-check': opt.value === modelValue }">
            {{ opt.label }}
          </span>
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { ChevronDown, Check } from 'lucide-vue-next';

export interface SelectOption {
  value: string;
  label: string;
}

const props = defineProps<{
  modelValue: string;
  options: SelectOption[];
  size?: 'sm' | 'md';
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const open = ref(false);
const wrapper = ref<HTMLElement | null>(null);
const optionRefs = ref<HTMLButtonElement[]>([]);

const selectedLabel = computed(() => {
  const found = props.options.find((o) => o.value === props.modelValue);
  return found?.label ?? props.modelValue;
});

function select(value: string) {
  emit('update:modelValue', value);
  open.value = false;
}

async function openAndFocusFirst() {
  open.value = true;
  await nextTick();
  optionRefs.value[0]?.focus();
}

function focusOption(index: number) {
  const clamped = Math.max(0, Math.min(index, props.options.length - 1));
  optionRefs.value[clamped]?.focus();
}

function handleClickOutside(e: MouseEvent) {
  if (wrapper.value && !wrapper.value.contains(e.target as Node)) {
    open.value = false;
  }
}

onMounted(() => document.addEventListener('click', handleClickOutside));
onUnmounted(() => document.removeEventListener('click', handleClickOutside));
</script>

<style lang="scss" scoped>
.csi-select {
  position: relative;
  display: inline-flex;

  &__trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $space-2;
    width: 100%;
    padding: $space-2 $space-3;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    color: var(--color-text-primary);
    font-size: $font-sm;
    cursor: pointer;
    text-align: left;
    @include transition(border-color, background);

    &:hover {
      border-color: var(--color-border-secondary);
      background: var(--color-bg-hover);
    }

    &:focus-visible {
      outline: none;
      border-color: var(--color-accent-blue);
      box-shadow: 0 0 0 2px rgba(96, 165, 250, 0.15);
    }
  }

  &__chevron {
    color: var(--color-text-tertiary);
    flex-shrink: 0;
    @include transition(transform);
  }

  &--open &__chevron {
    transform: rotate(180deg);
  }

  &--open &__trigger {
    border-color: var(--color-accent-blue);
  }

  // Small variant
  &--sm &__trigger {
    padding: $space-1 $space-2;
    font-size: $font-xs;
    border-radius: $radius-sm;
  }

  &__dropdown {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    right: 0;
    z-index: $z-dropdown;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3), 0 2px 8px rgba(0, 0, 0, 0.2);
    padding: $space-1;
    overflow-y: auto;
    max-height: 200px;
    @include custom-scrollbar;
  }

  &__option {
    display: flex;
    align-items: center;
    gap: $space-2;
    width: 100%;
    padding: $space-2 $space-3;
    border: none;
    border-radius: $radius-sm;
    background: transparent;
    color: var(--color-text-secondary);
    font-size: $font-sm;
    text-align: left;
    cursor: pointer;
    @include transition(background, color);

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    &:focus-visible {
      outline: none;
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    &--active {
      color: var(--color-accent-blue);
      font-weight: $font-weight-medium;

      &:hover {
        color: var(--color-accent-blue);
      }
    }
  }

  &--sm &__option {
    padding: $space-1 $space-2;
    font-size: $font-xs;
  }

  &__check {
    flex-shrink: 0;
    color: var(--color-accent-blue);
  }
}

// Dropdown transition
.csi-select-dropdown-enter-active {
  transition: opacity 150ms ease, transform 150ms ease;
}
.csi-select-dropdown-leave-active {
  transition: opacity 100ms ease, transform 100ms ease;
}
.csi-select-dropdown-enter-from,
.csi-select-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
