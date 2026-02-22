<template>
  <div class="chart-card">
    <h3 class="chart-card__title">
      Cost by Model
      <InfoTooltip text="API cost breakdown by Claude model. Input costs are for tokens sent to the model; output costs are for tokens generated. Opus is most expensive, Haiku is cheapest." />
    </h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';
import InfoTooltip from '../InfoTooltip.vue';

const props = defineProps<{
  data: Array<{ model: string; inputCost: number; outputCost: number; totalCost: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

function shortName(model: string): string {
  return model.replace(/claude-/i, '').replace(/-\d{8}$/, '').replace(/-/g, ' ');
}

const chartOptions = computed(() => ({
  tooltip: {
    trigger: 'axis' as const,
    axisPointer: { type: 'shadow' as const },
    formatter(params: Array<{ seriesName: string; value: number; marker: string }>) {
      if (!Array.isArray(params) || params.length === 0) return '';
      const header = (params[0] as { axisValue?: string }).axisValue ?? '';
      const total = params.reduce((s, p) => s + p.value, 0);
      const lines = params.map(
        (p) => `${p.marker} ${p.seriesName}: $${p.value.toFixed(4)}`,
      );
      return `<strong>${header}</strong><br/>${lines.join('<br/>')}<br/>Total: <strong>$${total.toFixed(2)}</strong>`;
    },
  },
  legend: {
    data: ['Input Cost', 'Output Cost'],
    bottom: 0,
    textStyle: { color: 'var(--color-text-secondary)', fontSize: 11 },
  },
  grid: { left: 50, right: 20, top: 20, bottom: 40, containLabel: true },
  xAxis: {
    type: 'category' as const,
    data: props.data.map((d) => shortName(d.model)),
    axisLabel: { rotate: 20, fontSize: 10 },
  },
  yAxis: {
    type: 'value' as const,
    axisLabel: { formatter: '${value}' },
    splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)' } },
  },
  series: [
    {
      name: 'Input Cost',
      type: 'bar' as const,
      stack: 'cost',
      data: props.data.map((d) => d.inputCost),
      itemStyle: {
        color: {
          type: 'linear' as const,
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#60a5fa' },
            { offset: 1, color: 'rgba(96,165,250,0.3)' },
          ],
        },
      },
      barMaxWidth: 32,
    },
    {
      name: 'Output Cost',
      type: 'bar' as const,
      stack: 'cost',
      data: props.data.map((d) => d.outputCost),
      itemStyle: {
        color: {
          type: 'linear' as const,
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#4ade80' },
            { offset: 1, color: 'rgba(74,222,128,0.3)' },
          ],
        },
        borderRadius: [3, 3, 0, 0],
      },
      barMaxWidth: 32,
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
