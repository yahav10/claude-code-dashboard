<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Model Distribution</h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  data: Array<{ model: string; totalInputTokens: number; totalOutputTokens: number; totalCostUsd: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const COLORS = ['#60a5fa', '#a78bfa', '#4ade80', '#fb923c', '#f87171', '#22d3ee'];

function shortName(model: string): string {
  return model.replace(/claude-/i, '').replace(/-\d{8}$/, '').replace(/-/g, ' ');
}

const chartOptions = computed(() => ({
  tooltip: {
    trigger: 'item' as const,
    formatter: (p: { name: string; value: number; percent: number }) =>
      `${p.name}<br/>${p.value.toLocaleString()} tokens (${p.percent}%)`,
  },
  legend: {
    bottom: 0,
    textStyle: { color: 'var(--color-text-secondary)', fontSize: 11 },
  },
  series: [
    {
      type: 'pie' as const,
      radius: ['40%', '70%'],
      center: ['50%', '45%'],
      data: props.data.map((d, i) => ({
        name: shortName(d.model),
        value: d.totalInputTokens + d.totalOutputTokens,
        itemStyle: { color: COLORS[i % COLORS.length] },
      })),
      label: { show: false },
      emphasis: {
        label: { show: true, fontWeight: 'bold' as const, fontSize: 13 },
        scaleSize: 6,
      },
      itemStyle: {
        borderColor: 'var(--color-bg-elevated)',
        borderWidth: 2,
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
