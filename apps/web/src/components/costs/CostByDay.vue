<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Daily Costs</h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';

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
  tooltip: { trigger: 'axis' as const },
  legend: {
    data: ['Daily Cost', '7-day Avg'],
    bottom: 0,
    textStyle: { color: 'var(--color-text-secondary)' },
  },
  xAxis: {
    type: 'category' as const,
    data: props.data.map((d) => d.date),
    axisLabel: { rotate: 45 },
  },
  yAxis: {
    type: 'value' as const,
    axisLabel: { formatter: '${value}' },
  },
  series: [
    {
      name: 'Daily Cost',
      type: 'line' as const,
      data: props.data.map((d) => d.costUsd),
      areaStyle: { color: 'rgba(167,139,250,0.15)' },
      itemStyle: { color: 'var(--color-chart-2)' },
      smooth: true,
    },
    {
      name: '7-day Avg',
      type: 'line' as const,
      data: movingAvg.value,
      lineStyle: { type: 'dashed' as const },
      itemStyle: { color: 'var(--color-chart-4)' },
      smooth: true,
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
