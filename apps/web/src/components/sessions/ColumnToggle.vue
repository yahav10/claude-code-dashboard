<template>
  <div class="column-toggle" ref="wrapper">
    <button class="column-toggle__trigger" @click="open = !open">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v18M3 12h18"/></svg>
      Columns
    </button>
    <div v-if="open" class="column-toggle__dropdown">
      <label
        v-for="col in columns"
        :key="col.id"
        class="column-toggle__item"
      >
        <input
          type="checkbox"
          :checked="col.visible"
          @change="toggle(col.id)"
        />
        <span>{{ col.label }}</span>
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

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
    padding: $space-1 $space-2;
    border-radius: $radius-sm;
    cursor: pointer;
    font-size: $font-sm;
    color: var(--color-text-secondary);
    @include transition(background);

    &:hover {
      background: var(--color-bg-hover);
    }

    input[type='checkbox'] {
      accent-color: var(--color-accent-blue);
    }
  }
}
</style>
