<template>
  <div class="chart-card">
    <h3 class="chart-card__title">
      Cache Hit Rate Trend
      <InfoTooltip text="Daily cache hit rate (line) alongside cache read token volume (bars). Shows how effectively your prompts are cached each day and the absolute volume of cached tokens." />
    </h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useEChart } from '../../composables/useEChart';
import InfoTooltip from '../InfoTooltip.vue';

const props = defineProps<{
  data: Array<{ date: string; cacheReadTokens: number; inputTokens: number; hitRate: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const FALLBACK_1 = '#60a5fa';
const FALLBACK_2 = '#a78bfa';
const color1 = ref(FALLBACK_1);
const color2 = ref(FALLBACK_2);
const textSecondary = ref('#9ca0b4');

onMounted(() => {
  const style = getComputedStyle(document.documentElement);
  color1.value = style.getPropertyValue('--color-chart-1').trim() || FALLBACK_1;
  color2.value = style.getPropertyValue('--color-chart-2').trim() || FALLBACK_2;
  textSecondary.value = style.getPropertyValue('--color-text-secondary').trim() || '#9ca0b4';
});

const chartOptions = computed(() => ({
  tooltip: {
    trigger: 'axis' as const,
    formatter: (params: any) => {
      const p = Array.isArray(params) ? params : [params];
      let html = `<strong>${p[0]?.axisValue}</strong>`;
      for (const item of p) {
        const val = item.seriesName === 'Hit Rate'
          ? `${(Number(item.value) * 100).toFixed(1)}%`
          : formatTokens(Number(item.value));
        html += `<br/>${item.marker} ${item.seriesName}: ${val}`;
      }
      return html;
    },
  },
  legend: {
    data: ['Hit Rate', 'Cache Read Tokens'],
    bottom: 0,
    textStyle: { color: textSecondary.value, fontSize: 11 },
  },
  grid: { left: 50, right: 50, top: 20, bottom: 40, containLabel: true },
  xAxis: {
    type: 'category' as const,
    data: props.data.map((d) => d.date),
    axisLabel: { rotate: 45, color: textSecondary.value, fontSize: 10 },
  },
  yAxis: [
    {
      type: 'value' as const,
      name: 'Hit Rate',
      min: 0,
      max: 1,
      axisLabel: {
        formatter: (v: number) => `${(v * 100).toFixed(0)}%`,
        color: textSecondary.value,
      },
      splitLine: { show: false },
    },
    {
      type: 'value' as const,
      name: 'Tokens',
      axisLabel: {
        formatter: (v: number) => formatTokens(v),
        color: textSecondary.value,
      },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)' } },
    },
  ],
  series: [
    {
      name: 'Hit Rate',
      type: 'line' as const,
      data: props.data.map((d) => d.hitRate),
      yAxisIndex: 0,
      smooth: true,
      symbol: 'none',
      lineStyle: { width: 2, color: color1.value },
      itemStyle: { color: color1.value },
      areaStyle: {
        color: {
          type: 'linear' as const,
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: `${color1.value}44` },
            { offset: 1, color: `${color1.value}04` },
          ],
        },
      },
    },
    {
      name: 'Cache Read Tokens',
      type: 'bar' as const,
      data: props.data.map((d) => d.cacheReadTokens),
      yAxisIndex: 1,
      barMaxWidth: 12,
      itemStyle: {
        color: {
          type: 'linear' as const,
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: color2.value },
            { offset: 1, color: `${color2.value}40` },
          ],
        },
        borderRadius: [2, 2, 0, 0],
      },
    },
  ],
}));

function formatTokens(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(0)}K`;
  return String(val);
}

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
    height: 280px;
  }
}
</style>
