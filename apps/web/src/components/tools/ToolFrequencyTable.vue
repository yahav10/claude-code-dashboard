<template>
  <div class="tool-table">
    <div class="tool-table__header">
      <h3 class="tool-table__title">Tool Details</h3>
      <div class="tool-table__search">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          v-model="searchQuery"
          type="text"
          class="tool-table__search-input"
          placeholder="Filter tools..."
        />
      </div>
    </div>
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
            <th class="tool-table__th tool-table__th--trend">Trend</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in sortedData" :key="row.name" class="tool-table__row">
            <td class="tool-table__td">{{ row.name }}</td>
            <td class="tool-table__td tool-table__td--num">{{ row.invocationCount.toLocaleString() }}</td>
            <td class="tool-table__td tool-table__td--num">{{ row.errorCount.toLocaleString() }}</td>
            <td class="tool-table__td tool-table__td--num">
              <div class="tool-table__error-bar-wrap">
                <div
                  class="tool-table__error-bar"
                  :class="{ 'tool-table__error-bar--warn': row.errorRate > 0.05, 'tool-table__error-bar--danger': row.errorRate > 0.15 }"
                  :style="{ width: `${Math.min(row.errorRate * 100, 100)}%` }"
                ></div>
                <span class="tool-table__error-pct">{{ (row.errorRate * 100).toFixed(1) }}%</span>
              </div>
            </td>
            <td class="tool-table__td tool-table__td--num">{{ row.avgTokens.toLocaleString() }}</td>
            <td class="tool-table__td tool-table__td--trend">
              <span :class="trendClass(row)">{{ trendIcon(row) }}</span>
            </td>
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

function cleanName(name: string): string {
  if (name.startsWith('mcp__plugin_')) return name.slice(12).replace(/_/g, ' ');
  if (name.startsWith('mcp__')) return name.slice(5).replace(/_/g, ' ');
  return name;
}

function isValid(name: string): boolean {
  return !name.includes('"') && !name.includes('=');
}

const searchQuery = ref('');

const cleanedData = computed(() =>
  props.data
    .filter((d) => isValid(d.name))
    .map((d) => ({ ...d, name: cleanName(d.name) }))
    .filter((d) => !searchQuery.value || d.name.toLowerCase().includes(searchQuery.value.toLowerCase())),
);

const avgInvocations = computed(() => {
  const valid = cleanedData.value;
  if (valid.length === 0) return 0;
  return valid.reduce((sum, d) => sum + d.invocationCount, 0) / valid.length;
});

function trendIcon(row: ToolStat & { name: string }): string {
  const ratio = avgInvocations.value > 0 ? row.invocationCount / avgInvocations.value : 1;
  if (ratio > 1.3) return '\u2197'; // ↗
  if (ratio < 0.7) return '\u2198'; // ↘
  return '\u2192'; // →
}

function trendClass(row: ToolStat & { name: string }): string {
  const ratio = avgInvocations.value > 0 ? row.invocationCount / avgInvocations.value : 1;
  if (ratio > 1.3) return 'tool-table__trend--up';
  if (ratio < 0.7) return 'tool-table__trend--down';
  return 'tool-table__trend--flat';
}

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
  const data = [...cleanedData.value];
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

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: $space-3;
    gap: $space-3;
  }

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
  }

  &__search {
    display: flex;
    align-items: center;
    gap: $space-1;
    padding: $space-1 $space-2;
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    color: var(--color-text-tertiary);
    @include transition(border-color);

    &:focus-within {
      border-color: var(--color-accent-blue);
    }
  }

  &__search-input {
    border: none;
    background: none;
    outline: none;
    color: var(--color-text-primary);
    font-size: $font-xs;
    width: 120px;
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

  &__error-bar-wrap {
    display: flex;
    align-items: center;
    gap: $space-2;
    justify-content: flex-end;
  }

  &__error-bar {
    height: 6px;
    border-radius: 3px;
    background: var(--color-accent-green, #34d399);
    min-width: 2px;
    max-width: 60px;
    @include transition(width);

    &--warn {
      background: var(--color-accent-orange);
    }

    &--danger {
      background: var(--color-accent-red);
    }
  }

  &__error-pct {
    font-size: $font-xs;
    min-width: 36px;
    text-align: right;
  }

  &__td--trend {
    text-align: center;
    font-size: $font-base;
  }

  &__th--trend {
    text-align: center;
    cursor: default;
  }

  &__trend--up {
    color: var(--color-accent-green);
  }

  &__trend--down {
    color: var(--color-accent-red);
  }

  &__trend--flat {
    color: var(--color-text-tertiary);
  }
}
</style>
