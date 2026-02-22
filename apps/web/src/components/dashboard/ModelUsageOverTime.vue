<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Model Usage Over Time</h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  data: Array<{ date: string; model: string; messageCount: number; costUsd: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const FALLBACK = ['#60a5fa', '#a78bfa', '#4ade80', '#fb923c', '#f87171', '#22d3ee'];
const palette = ref([...FALLBACK]);
const textSecondary = ref('#9ca0b4');

onMounted(() => {
  const style = getComputedStyle(document.documentElement);
  palette.value = FALLBACK.map((fb, i) => {
    const v = style.getPropertyValue(`--color-chart-${i + 1}`).trim();
    return v || fb;
  });
  textSecondary.value = style.getPropertyValue('--color-text-secondary').trim() || '#9ca0b4';
});

function shortModelName(model: string): string {
  return model.replace(/claude-/i, '').replace(/-\d{8}$/, '').replace(/-/g, ' ');
}

const chartData = computed(() => {
  const dates = [...new Set(props.data.map((d) => d.date))].sort();
  const models = [...new Set(props.data.map((d) => d.model))];

  // Build lookup: { date -> { model -> count } }
  const lookup = new Map<string, Map<string, number>>();
  for (const d of props.data) {
    if (!lookup.has(d.date)) lookup.set(d.date, new Map());
    lookup.get(d.date)!.set(d.model, d.messageCount);
  }

  return { dates, models, lookup };
});

const chartOptions = computed(() => {
  const { dates, models, lookup } = chartData.value;
  const c = palette.value;

  return {
    tooltip: {
      trigger: 'axis' as const,
      axisPointer: { type: 'cross' as const },
    },
    legend: {
      data: models.map(shortModelName),
      bottom: 0,
      textStyle: { color: textSecondary.value, fontSize: 11 },
    },
    grid: { left: 50, right: 20, top: 20, bottom: 60, containLabel: true },
    dataZoom: [
      {
        type: 'slider' as const,
        bottom: 24,
        height: 18,
        borderColor: 'transparent',
        backgroundColor: 'rgba(255,255,255,0.04)',
        fillerColor: 'rgba(96,165,250,0.15)',
        handleStyle: { color: '#60a5fa', borderColor: '#60a5fa' },
        textStyle: { color: textSecondary.value, fontSize: 10 },
        start: dates.length > 30 ? Math.max(0, 100 - (30 / dates.length) * 100) : 0,
        end: 100,
      },
    ],
    xAxis: {
      type: 'category' as const,
      data: dates,
      axisLabel: { rotate: 45, color: textSecondary.value, fontSize: 10 },
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { color: textSecondary.value },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)' } },
    },
    series: models.map((model, i) => ({
      name: shortModelName(model),
      type: 'line' as const,
      stack: 'Total',
      areaStyle: { opacity: 0.4 },
      smooth: true,
      symbol: 'none',
      itemStyle: { color: c[i % c.length] },
      data: dates.map((d) => lookup.get(d)?.get(model) ?? 0),
    })),
  };
});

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
    height: 320px;
  }
}
</style>
