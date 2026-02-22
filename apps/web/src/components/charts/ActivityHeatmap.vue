<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Activity Heatmap</h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  data: Array<{ date: string; sessionCount: number; messageCount: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Build a GitHub-style calendar grid: X = week columns, Y = day of week.
 * Each cell is [weekIndex, dayOfWeek, sessionCount, dateLabel].
 */
const calendarData = computed(() => {
  if (props.data.length === 0) return { weeks: [] as string[], cells: [] as Array<[number, number, number, string]> };

  const sorted = [...props.data].sort((a, b) => a.date.localeCompare(b.date));
  const lookup = new Map(sorted.map((d) => [d.date, d.sessionCount]));

  // Build continuous range from first to last date
  const start = new Date(sorted[0].date + 'T00:00:00');
  const end = new Date(sorted[sorted.length - 1].date + 'T00:00:00');

  const cells: Array<[number, number, number, string]> = [];
  const weeks: string[] = [];
  let weekIdx = -1;
  let lastWeek = -1;

  const cursor = new Date(start);
  while (cursor <= end) {
    const iso = cursor.toISOString().slice(0, 10);
    const dayOfWeek = cursor.getDay(); // 0=Sun
    const weekNum = getWeekNumber(cursor);

    if (weekNum !== lastWeek) {
      weekIdx++;
      // Label every other week to avoid crowding
      weeks.push(weekIdx % 2 === 0 ? iso.slice(5) : '');
      lastWeek = weekNum;
    }

    cells.push([weekIdx, dayOfWeek, lookup.get(iso) ?? 0, iso]);
    cursor.setDate(cursor.getDate() + 1);
  }

  return { weeks, cells };
});

function getWeekNumber(d: Date): number {
  const oneJan = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - oneJan.getTime()) / 86400000 + oneJan.getDay() + 1) / 7);
}

const maxVal = computed(() => Math.max(1, ...calendarData.value.cells.map((c) => c[2])));

const chartOptions = computed(() => {
  const { weeks, cells } = calendarData.value;

  return {
    tooltip: {
      formatter: (p: { data: [number, number, number, string] }) => {
        const [, day, count, date] = p.data;
        return `${date} (${DAYS[day]})<br/><strong>${count}</strong> sessions`;
      },
    },
    grid: { left: 40, right: 10, top: 10, bottom: 20, containLabel: false },
    xAxis: {
      type: 'category' as const,
      data: weeks,
      position: 'bottom' as const,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 9, color: 'var(--color-text-tertiary)' },
      splitArea: { show: false },
    },
    yAxis: {
      type: 'category' as const,
      data: DAYS,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 10, color: 'var(--color-text-tertiary)' },
    },
    visualMap: {
      min: 0,
      max: maxVal.value,
      show: false,
      inRange: {
        color: ['#1a1d2e', '#1e3a5f', '#2563eb', '#60a5fa'],
      },
    },
    series: [{
      type: 'heatmap' as const,
      data: cells,
      label: { show: false },
      itemStyle: { borderColor: 'var(--color-bg-elevated)', borderWidth: 2, borderRadius: 3 },
      emphasis: {
        itemStyle: { shadowBlur: 6, shadowColor: 'rgba(96,165,250,0.4)' },
      },
    }],
  };
});

useEChart(chartRef, chartOptions);
</script>

<style lang="scss" scoped>
.chart-card {
  @include card;
  padding: $space-4;

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-3;
  }

  &__canvas {
    width: 100%;
    height: 240px;
  }
}
</style>
