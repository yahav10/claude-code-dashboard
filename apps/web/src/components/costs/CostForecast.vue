<template>
  <div class="chart-card">
    <div class="chart-card__header">
      <h3 class="chart-card__title">
        Cost Forecast (30-day)
        <InfoTooltip text="Projects your next 30 days of spending based on recent daily averages. The dashed line is an estimate — actual costs will vary with usage patterns." />
      </h3>
      <span v-if="forecast30d !== null" class="chart-card__badge">
        Est. ${{ forecast30d.toFixed(0) }}
      </span>
    </div>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';
import InfoTooltip from '../InfoTooltip.vue';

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
  tooltip: {
    trigger: 'axis' as const,
    valueFormatter: (v: number) => `$${v.toFixed(2)}`,
  },
  legend: {
    data: ['Actual', 'Forecast'],
    bottom: 0,
    textStyle: { color: 'var(--color-text-secondary)', fontSize: 11 },
  },
  grid: { left: 50, right: 20, top: 20, bottom: 40, containLabel: true },
  xAxis: {
    type: 'category' as const,
    data: allDates.value,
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
      name: 'Actual',
      type: 'line' as const,
      data: actualData.value,
      smooth: true,
      symbol: 'none',
      lineStyle: { width: 2, color: '#a78bfa' },
      itemStyle: { color: '#a78bfa' },
      areaStyle: {
        color: {
          type: 'linear' as const,
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(167,139,250,0.3)' },
            { offset: 1, color: 'rgba(167,139,250,0.02)' },
          ],
        },
      },
    },
    {
      name: 'Forecast',
      type: 'line' as const,
      data: forecastData.value,
      smooth: true,
      symbol: 'none',
      lineStyle: { type: 'dashed' as const, width: 2, color: '#fb923c' },
      itemStyle: { color: '#fb923c' },
      areaStyle: {
        color: {
          type: 'linear' as const,
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(251,146,60,0.15)' },
            { offset: 1, color: 'rgba(251,146,60,0.01)' },
          ],
        },
      },
    },
  ],
}));

useEChart(chartRef, chartOptions);
</script>

<style lang="scss" scoped>
.chart-card {
  @include card;
  padding: $space-4;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: $space-3;
  }

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
  }

  &__badge {
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    color: #fb923c;
    background: rgba(251, 146, 60, 0.12);
    padding: 2px $space-2;
    border-radius: $radius-full;
  }

  &__canvas {
    width: 100%;
    height: 240px;
  }
}
</style>
