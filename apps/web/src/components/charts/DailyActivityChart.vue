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
  tooltip: { trigger: 'axis' as const },
  legend: { data: ['Sessions', 'Messages'], bottom: 0, textStyle: { color: 'var(--color-text-secondary)' } },
  xAxis: { type: 'category' as const, data: props.data.map((d) => d.date), axisLabel: { rotate: 45 } },
  yAxis: { type: 'value' as const },
  series: [
    { name: 'Sessions', type: 'bar' as const, stack: 'activity', data: props.data.map((d) => d.sessionCount), itemStyle: { color: 'var(--color-chart-1)' } },
    { name: 'Messages', type: 'bar' as const, stack: 'activity', data: props.data.map((d) => d.messageCount), itemStyle: { color: 'rgba(96,165,250,0.3)' } },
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
