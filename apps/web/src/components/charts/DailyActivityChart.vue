<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Daily Activity</h3>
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

const chartOptions = computed(() => ({
  tooltip: {
    trigger: 'axis' as const,
    axisPointer: { type: 'shadow' as const },
  },
  legend: {
    data: ['Messages', 'Sessions'],
    bottom: 0,
    textStyle: { color: 'var(--color-text-secondary)', fontSize: 11 },
  },
  grid: { left: 50, right: 50, top: 20, bottom: 40, containLabel: true },
  xAxis: {
    type: 'category' as const,
    data: props.data.map((d) => d.date),
    axisLabel: { rotate: 45, fontSize: 10 },
  },
  yAxis: [
    {
      type: 'value' as const,
      name: 'Messages',
      nameTextStyle: { color: 'var(--color-text-tertiary)', fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)' } },
    },
    {
      type: 'value' as const,
      name: 'Sessions',
      nameTextStyle: { color: 'var(--color-text-tertiary)', fontSize: 10 },
      splitLine: { show: false },
    },
  ],
  series: [
    {
      name: 'Messages',
      type: 'bar' as const,
      yAxisIndex: 0,
      data: props.data.map((d) => d.messageCount),
      itemStyle: {
        color: {
          type: 'linear' as const,
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#60a5fa' },
            { offset: 1, color: 'rgba(96,165,250,0.25)' },
          ],
        },
        borderRadius: [3, 3, 0, 0],
      },
      barMaxWidth: 24,
    },
    {
      name: 'Sessions',
      type: 'line' as const,
      yAxisIndex: 1,
      data: props.data.map((d) => d.sessionCount),
      smooth: true,
      symbol: 'circle',
      symbolSize: 5,
      itemStyle: { color: '#4ade80' },
      lineStyle: { width: 2 },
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
