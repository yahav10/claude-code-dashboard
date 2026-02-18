<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Cost Forecast (30-day)</h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  byDay: Array<{ date: string; costUsd: number }>;
  forecast30d: number | null;
}>();

const chartRef = ref<HTMLElement | null>(null);

const forecastDays = computed(() => {
  if (props.forecast30d === null || props.byDay.length === 0) return [];

  const dailyRate = props.forecast30d / 30;
  const lastDate = new Date(props.byDay[props.byDay.length - 1].date);
  const days: Array<{ date: string; costUsd: number }> = [];

  for (let i = 1; i <= 30; i++) {
    const d = new Date(lastDate);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().slice(0, 10);
    days.push({ date: dateStr, costUsd: +dailyRate.toFixed(4) });
  }
  return days;
});

const allDates = computed(() => [
  ...props.byDay.map((d) => d.date),
  ...forecastDays.value.map((d) => d.date),
]);

const actualData = computed(() => [
  ...props.byDay.map((d) => d.costUsd),
  ...forecastDays.value.map(() => null),
]);

const forecastData = computed(() => {
  if (forecastDays.value.length === 0) return [];
  const padding: Array<null> = new Array(Math.max(0, props.byDay.length - 1)).fill(null);
  const bridgeValue = props.byDay.length > 0 ? props.byDay[props.byDay.length - 1].costUsd : 0;
  return [
    ...padding,
    bridgeValue,
    ...forecastDays.value.map((d) => d.costUsd),
  ];
});

const chartOptions = computed(() => ({
  tooltip: { trigger: 'axis' as const },
  legend: {
    data: ['Actual', 'Forecast'],
    bottom: 0,
    textStyle: { color: 'var(--color-text-secondary)' },
  },
  xAxis: {
    type: 'category' as const,
    data: allDates.value,
    axisLabel: { rotate: 45 },
  },
  yAxis: {
    type: 'value' as const,
    axisLabel: { formatter: '${value}' },
  },
  series: [
    {
      name: 'Actual',
      type: 'line' as const,
      data: actualData.value,
      itemStyle: { color: 'var(--color-chart-2)' },
      smooth: true,
    },
    {
      name: 'Forecast',
      type: 'line' as const,
      data: forecastData.value,
      lineStyle: { type: 'dashed' as const },
      itemStyle: { color: 'var(--color-accent-orange)' },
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
