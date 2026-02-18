<template>
  <div class="tool-table">
    <h3 class="tool-table__title">Tool Details</h3>
    <div class="tool-table__wrapper">
      <table class="tool-table__table">
        <thead>
          <tr>
            <th
              v-for="col in columns"
              :key="col.key"
              class="tool-table__th"
              @click="toggleSort(col.key)"
            >
              {{ col.label }}
              <span v-if="sortKey === col.key" class="tool-table__sort-icon">
                {{ sortAsc ? '\u25B2' : '\u25BC' }}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in sortedData" :key="row.name" class="tool-table__row">
            <td class="tool-table__td">{{ row.name }}</td>
            <td class="tool-table__td tool-table__td--num">{{ row.invocationCount.toLocaleString() }}</td>
            <td class="tool-table__td tool-table__td--num">{{ row.errorCount.toLocaleString() }}</td>
            <td class="tool-table__td tool-table__td--num">{{ (row.errorRate * 100).toFixed(1) }}%</td>
            <td class="tool-table__td tool-table__td--num">{{ row.avgTokens.toLocaleString() }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

interface ToolStat {
  name: string;
  invocationCount: number;
  errorCount: number;
  errorRate: number;
  avgTokens: number;
}

const props = defineProps<{
  data: ToolStat[];
}>();

const columns = [
  { key: 'name', label: 'Tool Name' },
  { key: 'invocationCount', label: 'Invocations' },
  { key: 'errorCount', label: 'Errors' },
  { key: 'errorRate', label: 'Error %' },
  { key: 'avgTokens', label: 'Avg Tokens' },
] as const;

type SortKey = (typeof columns)[number]['key'];

const sortKey = ref<SortKey>('invocationCount');
const sortAsc = ref(false);

function toggleSort(key: SortKey) {
  if (sortKey.value === key) {
    sortAsc.value = !sortAsc.value;
  } else {
    sortKey.value = key;
    sortAsc.value = key === 'name';
  }
}

const sortedData = computed(() => {
  const data = [...props.data];
  const key = sortKey.value;
  const dir = sortAsc.value ? 1 : -1;

  return data.sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return dir * aVal.localeCompare(bVal);
    }
    return dir * ((aVal as number) - (bVal as number));
  });
});
</script>

<style lang="scss" scoped>
.tool-table {
  @include card;
  padding: $space-4;

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-3;
  }

  &__wrapper {
    overflow-x: auto;
    @include custom-scrollbar;
  }

  &__table {
    width: 100%;
    border-collapse: collapse;
    font-size: $font-sm;
  }

  &__th {
    text-align: left;
    padding: $space-2 $space-3;
    color: var(--color-text-tertiary);
    font-weight: $font-weight-semibold;
    font-size: $font-xs;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    border-bottom: 1px solid var(--color-border-primary);
    cursor: pointer;
    user-select: none;
    white-space: nowrap;

    &:hover {
      color: var(--color-text-primary);
    }
  }

  &__sort-icon {
    margin-left: $space-1;
    font-size: 10px;
  }

  &__row {
    @include transition(background-color);

    &:hover {
      background: var(--color-bg-hover);
    }
  }

  &__td {
    padding: $space-2 $space-3;
    color: var(--color-text-primary);
    border-bottom: 1px solid var(--color-border-secondary);

    &--num {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
  }
}
</style>
