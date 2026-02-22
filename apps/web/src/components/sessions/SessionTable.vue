<template>
  <div class="session-table">
    <div class="session-table__container" ref="tableContainerRef">
      <table class="session-table__table">
        <thead>
          <tr>
            <th
              v-for="header in table.getHeaderGroups()[0].headers"
              :key="header.id"
              class="session-table__th"
              :class="{ 'session-table__th--sortable': header.column.getCanSort() }"
              :style="{ width: `${header.getSize()}px` }"
              @click="header.column.getToggleSortingHandler()?.($event)"
            >
              <div class="session-table__th-content">
                <FlexRender :render="header.column.columnDef.header" :props="header.getContext()" />
                <span v-if="header.column.getIsSorted()" class="session-table__sort-icon">
                  {{ header.column.getIsSorted() === 'asc' ? '\u2191' : '\u2193' }}
                </span>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="rows.length === 0">
            <td :colspan="table.getVisibleFlatColumns().length" class="session-table__empty">
              No sessions found
            </td>
          </tr>
          <tr
            v-for="virtualRow in virtualRows"
            :key="rows[virtualRow.index].id"
            class="session-table__row"
            :style="{ height: `${virtualRow.size}px`, transform: `translateY(${virtualRow.start - rowVirtualizer.options.scrollMargin}px)` }"
            @click="goToSession(rows[virtualRow.index].original.id)"
          >
            <td
              v-for="cell in rows[virtualRow.index].getVisibleCells()"
              :key="cell.id"
              class="session-table__td"
            >
              <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <TablePagination
      v-if="totalPages > 1"
      :total="totalItems"
      :page="page"
      :page-size="pageSize"
      @update:page="$emit('page', $event)"
      @update:page-size="$emit('page-size', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, h } from 'vue';
import { useRouter } from 'vue-router';
import {
  useVueTable,
  getCoreRowModel,
  getSortedRowModel,
  FlexRender,
  createColumnHelper,
  type SortingState,
} from '@tanstack/vue-table';
import { useVirtualizer } from '@tanstack/vue-virtual';
import TablePagination from '../TablePagination.vue';

interface SessionRow {
  id: string;
  createdAt: string;
  projectPath: string;
  gitBranch: string | null;
  firstPrompt: string | null;
  messageCount: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCostUsd: number;
  durationMs: number;
  toolCallCount: number;
  errorCount: number;
  modelsUsed: string[];
}

interface ColumnDef {
  id: string;
  label: string;
  visible: boolean;
}

const props = defineProps<{
  data: SessionRow[];
  page: number;
  totalPages: number;
  totalItems?: number;
  pageSize?: number;
  columnVisibility: ColumnDef[];
}>();

defineEmits<{
  page: [page: number];
  'page-size': [size: number];
}>();

const totalItems = computed(() => props.totalItems ?? props.data.length * props.totalPages);
const pageSize = computed(() => props.pageSize ?? 50);

const router = useRouter();

function goToSession(id: string) {
  router.push(`/sessions/${id}`);
}

const sorting = ref<SortingState>([]);
const tableContainerRef = ref<HTMLElement | null>(null);

const columnHelper = createColumnHelper<SessionRow>();

const allColumns = [
  columnHelper.accessor('createdAt', {
    id: 'createdAt',
    header: 'Date',
    size: 150,
    cell: (info) => {
      const d = new Date(info.getValue());
      const relative = formatRelativeTime(d);
      const absolute = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      return h('div', { class: 'session-table__date-cell' }, [
        h('span', { class: 'session-table__date-relative' }, relative),
        h('span', { class: 'session-table__date-absolute' }, absolute),
      ]);
    },
  }),
  columnHelper.accessor('projectPath', {
    id: 'projectPath',
    header: 'Project',
    size: 160,
    cell: (info) => {
      const p = info.getValue();
      const name = p ? p.split('/').pop() || p : '-';
      if (name === '-') return '-';
      const abbr = name.slice(0, 2).toUpperCase();
      const color = projectColor(name);
      return h('div', { class: 'session-table__project-cell' }, [
        h('span', {
          class: 'session-table__project-badge',
          style: { background: `${color}22`, color },
        }, abbr),
        h('span', { class: 'session-table__project-name' }, name),
      ]);
    },
  }),
  columnHelper.accessor('gitBranch', {
    id: 'gitBranch',
    header: 'Branch',
    size: 140,
    cell: (info) => info.getValue() || '-',
  }),
  columnHelper.accessor('firstPrompt', {
    id: 'firstPrompt',
    header: 'First Prompt',
    size: 220,
    cell: (info) => {
      const v = info.getValue();
      return v && v.length > 60 ? v.slice(0, 60) + '\u2026' : v || '-';
    },
  }),
  columnHelper.accessor('messageCount', {
    id: 'messageCount',
    header: 'Msgs',
    size: 70,
  }),
  columnHelper.accessor('totalInputTokens', {
    id: 'totalInputTokens',
    header: 'Tokens In',
    size: 100,
    cell: (info) => formatTokens(info.getValue()),
  }),
  columnHelper.accessor('totalOutputTokens', {
    id: 'totalOutputTokens',
    header: 'Tokens Out',
    size: 100,
    cell: (info) => formatTokens(info.getValue()),
  }),
  columnHelper.accessor('totalCostUsd', {
    id: 'totalCostUsd',
    header: 'Cost',
    size: 80,
    cell: (info) => {
      const v = info.getValue();
      return v < 1 ? `$${v.toFixed(4)}` : `$${v.toFixed(2)}`;
    },
  }),
  columnHelper.accessor('durationMs', {
    id: 'durationMs',
    header: 'Duration',
    size: 90,
    cell: (info) => {
      const ms = info.getValue();
      const totalSec = Math.floor(ms / 1000);
      const m = Math.floor(totalSec / 60);
      const s = totalSec % 60;
      return m > 0 ? `${m}m ${s}s` : `${s}s`;
    },
  }),
  columnHelper.accessor('toolCallCount', {
    id: 'toolCallCount',
    header: 'Tools',
    size: 70,
  }),
  columnHelper.accessor('errorCount', {
    id: 'errorCount',
    header: 'Errors',
    size: 70,
    cell: (info) => {
      const v = info.getValue();
      return v > 0 ? `\u26A0 ${v}` : '0';
    },
  }),
  columnHelper.accessor((row) => row.modelsUsed.join(', '), {
    id: 'modelsUsed',
    header: 'Model',
    size: 140,
    cell: (info) => {
      const v = info.getValue() as string;
      return v || '-';
    },
  }),
];

const visibilityMap = computed(() => {
  const map: Record<string, boolean> = {};
  for (const col of props.columnVisibility) {
    map[col.id] = col.visible;
  }
  return map;
});

const table = useVueTable({
  get data() { return props.data; },
  columns: allColumns,
  state: {
    get sorting() { return sorting.value; },
    get columnVisibility() { return visibilityMap.value; },
  },
  onSortingChange: (updater) => {
    sorting.value = typeof updater === 'function' ? updater(sorting.value) : updater;
  },
  getCoreRowModel: getCoreRowModel(),
  getSortedRowModel: getSortedRowModel(),
  enableMultiSort: true,
});

const rows = computed(() => table.getRowModel().rows);

const rowVirtualizer = useVirtualizer({
  get count() { return rows.value.length; },
  getScrollElement: () => tableContainerRef.value,
  estimateSize: () => 40,
  overscan: 20,
});

const virtualRows = computed(() => rowVirtualizer.value.getVirtualItems());

function formatRelativeTime(date: Date): string {
  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return `${Math.floor(diffDay / 30)}mo ago`;
}

const PROJECT_COLORS = [
  '#a78bfa', '#60a5fa', '#34d399', '#fbbf24', '#f87171',
  '#fb923c', '#e879f9', '#2dd4bf', '#818cf8', '#f472b6',
];

function projectColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PROJECT_COLORS[Math.abs(hash) % PROJECT_COLORS.length];
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
</script>

<style lang="scss" scoped>
.session-table {
  @include card;
  display: flex;
  flex-direction: column;

  &__container {
    overflow: auto;
    max-height: calc(100vh - 280px);
    @include custom-scrollbar;
  }

  &__table {
    width: 100%;
    border-collapse: collapse;
    font-size: $font-sm;
  }

  &__th {
    position: sticky;
    top: 0;
    z-index: 1;
    text-align: left;
    padding: $space-2 $space-3;
    background: var(--color-bg-elevated);
    color: var(--color-text-tertiary);
    font-weight: $font-weight-medium;
    border-bottom: 1px solid var(--color-border-primary);
    white-space: nowrap;

    &--sortable {
      cursor: pointer;
      user-select: none;

      &:hover {
        color: var(--color-text-primary);
      }
    }
  }

  &__th-content {
    display: flex;
    align-items: center;
    gap: $space-1;
  }

  &__sort-icon {
    font-size: $font-xs;
    color: var(--color-accent-blue);
  }

  &__row {
    cursor: pointer;
    @include transition(background);

    &:hover {
      background: var(--color-bg-hover);
    }
  }

  &__td {
    padding: $space-2 $space-3;
    color: var(--color-text-secondary);
    border-bottom: 1px solid var(--color-border-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 220px;
  }

  &__empty {
    text-align: center;
    padding: $space-8;
    color: var(--color-text-tertiary);
  }
}

// ── Cell-level styles (not scoped to .session-table because render functions) ──
.session-table__date-cell {
  display: flex;
  flex-direction: column;
  gap: 1px;
  line-height: 1.3;
}

.session-table__date-relative {
  color: var(--color-text-primary);
  font-weight: $font-weight-medium;
  font-size: $font-sm;
}

.session-table__date-absolute {
  color: var(--color-text-tertiary);
  font-size: $font-xs;
}

.session-table__project-cell {
  display: flex;
  align-items: center;
  gap: $space-2;
}

.session-table__project-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: $radius-sm;
  font-size: 10px;
  font-weight: $font-weight-bold;
  letter-spacing: 0.03em;
  flex-shrink: 0;
}

.session-table__project-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
