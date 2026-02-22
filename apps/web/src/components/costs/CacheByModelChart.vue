<template>
  <div class="chart-card">
    <h3 class="chart-card__title">
      Cache Efficiency by Model
      <InfoTooltip text="Cache hit rate per Claude model. Models with consistent prompt prefixes (like system instructions) tend to have higher hit rates. Identify which models could benefit from better prompt structuring." />
    </h3>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useEChart } from '../../composables/useEChart';
import InfoTooltip from '../InfoTooltip.vue';

const props = defineProps<{
  data: Array<{ model: string; cacheReadTokens: number; inputTokens: number; hitRate: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const FALLBACK = ['#60a5fa', '#a78bfa', '#4ade80', '#fb923c', '#f87171', '#22d3ee'];
const palette = ref([...FALLBACK]);
const textColor = ref('#e4e6f0');
const textSecondary = ref('#9ca0b4');

onMounted(() => {
  const style = getComputedStyle(document.documentElement);
  palette.value = FALLBACK.map((fb, i) => {
    const v = style.getPropertyValue(`--color-chart-${i + 1}`).trim();
    return v || fb;
  });
  textColor.value = style.getPropertyValue('--color-text-primary').trim() || '#e4e6f0';
  textSecondary.value = style.getPropertyValue('--color-text-secondary').trim() || '#9ca0b4';
});

function shortModelName(model: string): string {
  // "claude-sonnet-4-5-20250929" → "Sonnet 4.5"
  if (model.includes('opus')) return model.replace(/claude-/i, '').replace(/-\d{8}$/, '').replace(/-/g, ' ');
  if (model.includes('sonnet')) return model.replace(/claude-/i, '').replace(/-\d{8}$/, '').replace(/-/g, ' ');
  if (model.includes('haiku')) return model.replace(/claude-/i, '').replace(/-\d{8}$/, '').replace(/-/g, ' ');
  return model;
}

const sortedData = computed(() =>
  [...props.data].sort((a, b) => b.hitRate - a.hitRate),
);

const chartOptions = computed(() => {
  const c = palette.value;
  return {
    tooltip: {
      trigger: 'axis' as const,
      axisPointer: { type: 'shadow' as const },
      formatter: (params: any) => {
        const p = Array.isArray(params) ? params[0] : params;
        const item = sortedData.value[p.dataIndex];
        if (!item) return '';
        return `<strong>${shortModelName(item.model)}</strong><br/>` +
          `Hit Rate: ${(item.hitRate * 100).toFixed(1)}%<br/>` +
          `Cache Read: ${formatTokens(item.cacheReadTokens)}<br/>` +
          `Input: ${formatTokens(item.inputTokens)}`;
      },
    },
    grid: { left: 10, right: 60, top: 8, bottom: 8, containLabel: true },
    xAxis: {
      type: 'value' as const,
      min: 0,
      max: 1,
      axisLabel: {
        formatter: (v: number) => `${(v * 100).toFixed(0)}%`,
        color: textSecondary.value,
      },
      splitLine: { show: false },
    },
    yAxis: {
      type: 'category' as const,
      data: sortedData.value.map((d) => shortModelName(d.model)),
      axisLabel: { fontSize: 11, color: textSecondary.value },
      axisTick: { show: false },
      axisLine: { show: false },
    },
    series: [
      {
        type: 'bar' as const,
        data: sortedData.value.map((d, i) => ({
          value: d.hitRate,
          itemStyle: {
            color: c[i % c.length],
            borderRadius: [0, 4, 4, 0],
          },
        })),
        barMaxWidth: 22,
        label: {
          show: true,
          position: 'right' as const,
          formatter: (p: any) => `${(Number(p.value) * 100).toFixed(1)}%`,
          fontSize: 11,
          color: textColor.value,
        },
      },
    ],
  };
});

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
