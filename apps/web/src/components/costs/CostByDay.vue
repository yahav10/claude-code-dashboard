<template>
  <div class="chart-card">
    <h3 class="chart-card__title">
      Daily Costs
      <InfoTooltip text="Daily API cost trend with a 7-day moving average. The dashed line smooths out day-to-day fluctuations to show the underlying spending pattern." />
    </h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';
import InfoTooltip from '../InfoTooltip.vue';

const props = defineProps<{
  data: Array<{ date: string; costUsd: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const movingAvg = computed(() => {
  const window = 7;
  return props.data.map((_, i) => {
    const start = Math.max(0, i - window + 1);
    const slice = props.data.slice(start, i + 1);
    return +(slice.reduce((sum, d) => sum + d.costUsd, 0) / slice.length).toFixed(4);
  });
});

const chartOptions = computed(() => ({
  tooltip: {
    trigger: 'axis' as const,
    valueFormatter: (v: number) => `$${v.toFixed(2)}`,
  },
  legend: {
    data: ['Daily Cost', '7-day Avg'],
    bottom: 0,
    textStyle: { color: 'var(--color-text-secondary)', fontSize: 11 },
  },
  grid: { left: 50, right: 20, top: 20, bottom: 40, containLabel: true },
  xAxis: {
    type: 'category' as const,
    data: props.data.map((d) => d.date),
    axisLabel: { rotate: 45, fontSize: 10 },
    boundaryGap: false,
  },
  yAxis: {
    type: 'value' as const,
    axisLabel: { formatter: '${value}' },
    splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)' } },
  },
  series: [
    {
      name: 'Daily Cost',
      type: 'line' as const,
      data: props.data.map((d) => d.costUsd),
      smooth: true,
      symbol: 'none',
      lineStyle: { width: 2, color: '#a78bfa' },
      itemStyle: { color: '#a78bfa' },
      areaStyle: {
        color: {
          type: 'linear' as const,
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(167,139,250,0.35)' },
            { offset: 1, color: 'rgba(167,139,250,0.02)' },
          ],
        },
      },
    },
    {
      name: '7-day Avg',
      type: 'line' as const,
      data: movingAvg.value,
      smooth: true,
      symbol: 'none',
      lineStyle: { type: 'dashed' as const, width: 2, color: '#fb923c' },
      itemStyle: { color: '#fb923c' },
    },
  ],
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
