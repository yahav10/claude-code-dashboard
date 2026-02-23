<template>
  <div class="column-toggle" ref="wrapper">
    <button class="column-toggle__trigger" @click="open = !open">
      <Columns3 :size="16" />
      Columns
    </button>
    <div v-if="open" class="column-toggle__dropdown">
      <button
        v-for="col in columns"
        :key="col.id"
        class="column-toggle__item"
        @click="toggle(col.id)"
      >
        <span class="column-toggle__check" :class="{ 'column-toggle__check--on': col.visible }">
          <Check v-if="col.visible" :size="12" />
        </span>
        <span>{{ col.label }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { Columns3, Check } from 'lucide-vue-next';

interface Column {
  id: string;
  label: string;
  visible: boolean;
}

const props = defineProps<{ columns: Column[] }>();
const emit = defineEmits<{ 'update:columns': [columns: Column[]] }>();

const open = ref(false);
const wrapper = ref<HTMLElement | null>(null);

function toggle(id: string) {
  const updated = props.columns.map((c) =>
    c.id === id ? { ...c, visible: !c.visible } : c,
  );
  emit('update:columns', updated);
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
.column-toggle {
  position: relative;

  &__trigger {
    display: flex;
    align-items: center;
    gap: $space-1;
    padding: $space-1 $space-3;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    color: var(--color-text-secondary);
    font-size: $font-sm;
    cursor: pointer;
    @include transition(background, border-color);
    white-space: nowrap;

    &:hover {
      background: var(--color-bg-hover);
    }
  }

  &__dropdown {
    position: absolute;
    right: 0;
    top: calc(100% + $space-1);
    z-index: 10;
    @include card;
    padding: $space-2;
    min-width: 180px;
    max-height: 300px;
    overflow-y: auto;
    @include custom-scrollbar;
  }

  &__item {
    display: flex;
    align-items: center;
    gap: $space-2;
    width: 100%;
    padding: $space-1 $space-2;
    border: none;
    border-radius: $radius-sm;
    background: transparent;
    cursor: pointer;
    font-size: $font-sm;
    color: var(--color-text-secondary);
    text-align: left;
    @include transition(background, color);

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }
  }

  &__check {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    border-radius: 3px;
    border: 1.5px solid var(--color-border-secondary);
    background: transparent;
    flex-shrink: 0;
    @include transition(background, border-color);

    &--on {
      background: var(--color-accent-blue);
      border-color: var(--color-accent-blue);
      color: #fff;
    }
  }
}
</style>
