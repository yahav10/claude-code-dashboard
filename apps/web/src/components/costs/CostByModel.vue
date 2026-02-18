<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Cost by Model</h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  data: Array<{ model: string; inputCost: number; outputCost: number; totalCost: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const chartOptions = computed(() => ({
  tooltip: {
    trigger: 'axis' as const,
    axisPointer: { type: 'shadow' as const },
    formatter(params: Array<{ seriesName: string; value: number; marker: string }>) {
      if (!Array.isArray(params) || params.length === 0) return '';
      const header = (params[0] as { axisValue?: string }).axisValue ?? '';
      const lines = params.map(
        (p: { marker: string; seriesName: string; value: number }) =>
          `${p.marker} ${p.seriesName}: $${p.value.toFixed(4)}`,
      );
      return `${header}<br/>${lines.join('<br/>')}`;
    },
  },
  legend: {
    data: ['Input Cost', 'Output Cost'],
    bottom: 0,
    textStyle: { color: 'var(--color-text-secondary)' },
  },
  xAxis: {
    type: 'category' as const,
    data: props.data.map((d) => d.model),
    axisLabel: { rotate: 30 },
  },
  yAxis: {
    type: 'value' as const,
    axisLabel: { formatter: '${value}' },
  },
  series: [
    {
      name: 'Input Cost',
      type: 'bar' as const,
      stack: 'cost',
      data: props.data.map((d) => d.inputCost),
      itemStyle: { color: 'var(--color-chart-1)' },
    },
    {
      name: 'Output Cost',
      type: 'bar' as const,
      stack: 'cost',
      data: props.data.map((d) => d.outputCost),
      itemStyle: { color: 'var(--color-chart-3)' },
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
