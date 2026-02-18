<template>
  <div class="sessions-page">
    <div class="sessions-page__header">
      <h2 class="sessions-page__title">Sessions</h2>
      <div class="sessions-page__actions">
        <span class="sessions-page__count">{{ store.total }} sessions</span>
        <ColumnToggle :columns="columnDefs" @update:columns="columnDefs = $event" />
      </div>
    </div>

    <SessionFilters @update:filters="onFilterChange" />

    <div v-if="store.loading" class="sessions-page__loading">
      <div class="skeleton" style="height: 400px"></div>
    </div>
    <div v-else-if="store.error" class="sessions-page__error">
      <p>{{ store.error }}</p>
      <button @click="store.fetch()">Retry</button>
    </div>
    <SessionTable
      v-else
      :data="store.items"
      :page="store.page"
      :total-pages="store.totalPages"
      :column-visibility="columnDefs"
      @page="onPageChange"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useSessionsStore, type SessionFilters as Filters } from '../stores/sessions';
import SessionFilters from '../components/sessions/SessionFilters.vue';
import SessionTable from '../components/sessions/SessionTable.vue';
import ColumnToggle from '../components/sessions/ColumnToggle.vue';

const store = useSessionsStore();

const STORAGE_KEY = 'csi-column-visibility';

const defaultColumns = [
  { id: 'createdAt', label: 'Date', visible: true },
  { id: 'projectPath', label: 'Project', visible: true },
  { id: 'gitBranch', label: 'Branch', visible: true },
  { id: 'firstPrompt', label: 'First Prompt', visible: true },
  { id: 'messageCount', label: 'Messages', visible: true },
  { id: 'totalInputTokens', label: 'Tokens In', visible: true },
  { id: 'totalOutputTokens', label: 'Tokens Out', visible: true },
  { id: 'totalCostUsd', label: 'Cost', visible: true },
  { id: 'durationMs', label: 'Duration', visible: true },
  { id: 'toolCallCount', label: 'Tools', visible: false },
  { id: 'errorCount', label: 'Errors', visible: true },
  { id: 'modelsUsed', label: 'Model', visible: true },
];

function loadColumnDefs() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  return defaultColumns;
}

const columnDefs = ref(loadColumnDefs());

watch(columnDefs, (val) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(val));
}, { deep: true });

function onFilterChange(filters: Record<string, unknown>) {
  store.setFilters(filters as Filters);
  store.setPage(1);
  store.fetch();
}

function onPageChange(page: number) {
  store.setPage(page);
  store.fetch();
}

onMounted(() => {
  store.fetch();
});
</script>

<style lang="scss" scoped>
.sessions-page {
  display: flex;
  flex-direction: column;
  gap: $space-3;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    font-size: $font-xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: $space-3;
  }

  &__count {
    font-size: $font-sm;
    color: var(--color-text-tertiary);
  }

  &__loading {
    @include card;
  }

  &__error {
    @include card;
    padding: $space-8;
    text-align: center;
    color: var(--color-error);

    button {
      margin-top: $space-4;
      padding: $space-2 $space-6;
      background: var(--color-accent-blue);
      color: var(--color-text-inverse);
      border-radius: $radius-md;
      cursor: pointer;
    }
  }
}
</style>
