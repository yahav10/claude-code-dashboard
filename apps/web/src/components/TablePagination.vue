<template>
  <div class="table-pagination">
    <span class="table-pagination__info">
      Showing {{ startItem }}&ndash;{{ endItem }} of {{ total.toLocaleString() }}
    </span>

    <div class="table-pagination__per-page">
      <span class="table-pagination__per-page-label">Rows per page</span>
      <select class="table-pagination__select" :value="pageSize" @change="onPageSizeChange">
        <option v-for="size in sizes" :key="size" :value="size">{{ size }}</option>
      </select>
    </div>

    <div class="table-pagination__nav">
      <button class="table-pagination__btn" :disabled="page <= 1" @click="emit('update:page', 1)" title="First">
        |&laquo;
      </button>
      <button class="table-pagination__btn" :disabled="page <= 1" @click="emit('update:page', page - 1)" title="Previous">
        &laquo;
      </button>
      <button
        v-for="p in visiblePages"
        :key="p"
        class="table-pagination__btn"
        :class="{ 'table-pagination__btn--active': p === page }"
        @click="emit('update:page', p)"
      >
        {{ p }}
      </button>
      <span v-if="totalPages > 5 && page < totalPages - 2" class="table-pagination__ellipsis">&hellip;</span>
      <button
        v-if="totalPages > 5 && page < totalPages - 2"
        class="table-pagination__btn"
        @click="emit('update:page', totalPages)"
      >
        {{ totalPages }}
      </button>
      <button class="table-pagination__btn" :disabled="page >= totalPages" @click="emit('update:page', page + 1)" title="Next">
        &raquo;
      </button>
      <button class="table-pagination__btn" :disabled="page >= totalPages" @click="emit('update:page', totalPages)" title="Last">
        &raquo;|
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  total: number;
  page: number;
  pageSize: number;
  pageSizes?: number[];
}>();

const emit = defineEmits<{
  'update:page': [page: number];
  'update:pageSize': [size: number];
}>();

const sizes = computed(() => props.pageSizes ?? [25, 50, 100]);
const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)));
const startItem = computed(() => (props.page - 1) * props.pageSize + 1);
const endItem = computed(() => Math.min(props.page * props.pageSize, props.total));

const visiblePages = computed(() => {
  const pages: number[] = [];
  const start = Math.max(1, props.page - 2);
  const end = Math.min(totalPages.value, start + 4);
  for (let i = start; i <= end; i++) pages.push(i);
  return pages;
});

function onPageSizeChange(e: Event) {
  const size = Number((e.target as HTMLSelectElement).value);
  emit('update:pageSize', size);
  emit('update:page', 1);
}
</script>

<style lang="scss" scoped>
.table-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: $space-3 $space-4;
  border-top: 1px solid var(--color-border-secondary);
  font-size: $font-xs;
  gap: $space-4;
  flex-wrap: wrap;

  &__info {
    color: var(--color-text-secondary);
    white-space: nowrap;
  }

  &__per-page {
    display: flex;
    align-items: center;
    gap: $space-2;
  }

  &__per-page-label {
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    font-weight: $font-weight-semibold;
    letter-spacing: 0.04em;
  }

  &__select {
    padding: $space-1 $space-2;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-sm;
    color: var(--color-text-primary);
    font-size: $font-xs;

    &:focus {
      border-color: var(--color-border-focus);
      outline: none;
    }
  }

  &__nav {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  &__btn {
    min-width: 28px;
    height: 28px;
    padding: 0 $space-1;
    border-radius: $radius-sm;
    font-size: $font-xs;
    color: var(--color-text-secondary);
    border: 1px solid transparent;
    @include transition(background, color, border-color);

    &:hover:not(:disabled) {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    &:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    &--active {
      background: var(--color-accent-blue);
      color: var(--color-text-inverse);
      border-color: var(--color-accent-blue);
      font-weight: $font-weight-semibold;

      &:hover {
        background: var(--color-accent-blue);
        color: var(--color-text-inverse);
      }
    }
  }

  &__ellipsis {
    color: var(--color-text-tertiary);
    padding: 0 $space-1;
  }
}
</style>
