<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Error Rate by Tool</h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  data: Array<{ name: string; invocationCount: number; errorRate: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const chartOptions = computed(() => ({
  tooltip: { trigger: 'axis' as const },
  legend: {
    data: ['Invocations', 'Error Rate'],
    bottom: 0,
    textStyle: { color: 'var(--color-text-secondary)' },
  },
  xAxis: {
    type: 'category' as const,
    data: props.data.map((d) => d.name),
    axisLabel: { rotate: 30 },
  },
  yAxis: [
    {
      type: 'value' as const,
      name: 'Invocations',
      position: 'left' as const,
    },
    {
      type: 'value' as const,
      name: 'Error %',
      position: 'right' as const,
      axisLabel: { formatter: '{value}%' },
      max: 100,
    },
  ],
  series: [
    {
      name: 'Invocations',
      type: 'bar' as const,
      yAxisIndex: 0,
      data: props.data.map((d) => d.invocationCount),
      itemStyle: { color: 'var(--color-chart-1)' },
    },
    {
      name: 'Error Rate',
      type: 'line' as const,
      yAxisIndex: 1,
      data: props.data.map((d) => +(d.errorRate * 100).toFixed(1)),
      itemStyle: { color: 'var(--color-accent-red)' },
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
