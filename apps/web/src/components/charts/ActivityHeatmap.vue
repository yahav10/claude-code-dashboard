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
  data: Array<{ date: string; sessionCount: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 24 }, (_, i) => `${i}:00`);

const heatmapData = computed(() => {
  const grid = new Map<string, number>();
  for (const item of props.data) {
    const d = new Date(item.date);
    const key = `${d.getDay()}-${d.getHours()}`;
    grid.set(key, (grid.get(key) ?? 0) + item.sessionCount);
  }

  const result: Array<[number, number, number]> = [];
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      result.push([hour, day, grid.get(`${day}-${hour}`) ?? 0]);
    }
  }
  return result;
});

const maxVal = computed(() => Math.max(1, ...heatmapData.value.map((d) => d[2])));

const chartOptions = computed(() => ({
  tooltip: { formatter: (p: { data: [number, number, number] }) => `${DAYS[p.data[1]]} ${HOURS[p.data[0]]}: ${p.data[2]} sessions` },
  xAxis: { type: 'category' as const, data: HOURS, splitArea: { show: true } },
  yAxis: { type: 'category' as const, data: DAYS },
  visualMap: { min: 0, max: maxVal.value, show: false, inRange: { color: ['#161822', '#60a5fa'] } },
  series: [{
    type: 'heatmap' as const,
    data: heatmapData.value,
    label: { show: false },
    emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)' } },
  }],
}));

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
