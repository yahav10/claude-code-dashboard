<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Tool Usage</h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  data: Array<{ name: string; invocationCount: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const sorted = computed(() =>
  [...props.data].sort((a, b) => a.invocationCount - b.invocationCount),
);

const chartOptions = computed(() => ({
  tooltip: {
    trigger: 'axis' as const,
    axisPointer: { type: 'shadow' as const },
  },
  grid: { left: 120, right: 20, top: 10, bottom: 10, containLabel: false },
  xAxis: {
    type: 'value' as const,
  },
  yAxis: {
    type: 'category' as const,
    data: sorted.value.map((d) => d.name),
    axisLabel: {
      width: 110,
      overflow: 'truncate' as const,
    },
  },
  series: [
    {
      type: 'bar' as const,
      data: sorted.value.map((d) => d.invocationCount),
      itemStyle: { color: 'var(--color-chart-1)' },
      barMaxWidth: 24,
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
