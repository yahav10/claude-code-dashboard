<template>
  <div class="chart-card">
    <div class="chart-card__header">
      <h3 class="chart-card__title">
        Token Flow by Model
        <InfoTooltip text="Shows the full token breakdown for each model: input tokens sent, estimated output tokens, tokens served from cache, and tokens used to create cache entries." />
      </h3>
      <div class="chart-card__legend">
        <span class="chart-card__legend-item">
          <span class="chart-card__legend-dot" style="background: #60a5fa"></span> Input
        </span>
        <span class="chart-card__legend-item">
          <span class="chart-card__legend-dot" style="background: #a78bfa"></span> Output
        </span>
        <span class="chart-card__legend-item">
          <span class="chart-card__legend-dot" style="background: #4ade80"></span> Cache Read
        </span>
        <span class="chart-card__legend-item">
          <span class="chart-card__legend-dot" style="background: #fb923c"></span> Cache Create
        </span>
      </div>
    </div>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';
import InfoTooltip from '../InfoTooltip.vue';

const props = defineProps<{
  byModel: Array<{
    model: string;
    cacheReadTokens: number;
    cacheCreationTokens: number;
    inputTokens: number;
    costUsd: number;
    hitRate: number;
  }>;
  totalInputTokens: number;
  totalOutputTokens: number;
}>();

const chartRef = ref<HTMLElement | null>(null);

function shortName(model: string): string {
  return model.replace(/claude-/i, '').replace(/-\d{8}$/, '').replace(/-/g, ' ');
}

function formatTokens(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(0)}K`;
  return String(val);
}

// Estimate output tokens per model proportionally
const outputByModel = computed(() => {
  const totalInput = props.byModel.reduce((s, m) => s + m.inputTokens, 0);
  if (totalInput === 0) return props.byModel.map(() => 0);
  return props.byModel.map((m) => Math.round((m.inputTokens / totalInput) * props.totalOutputTokens));
});

const chartOptions = computed(() => {
  const models = props.byModel.map((m) => shortName(m.model));

  return {
    tooltip: {
      trigger: 'axis' as const,
      axisPointer: { type: 'shadow' as const },
      formatter: (params: Array<{ seriesName: string; value: number; marker: string }>) => {
        if (!Array.isArray(params) || params.length === 0) return '';
        const header = (params[0] as { axisValue?: string }).axisValue ?? '';
        const total = params.reduce((s, p) => s + (p.value ?? 0), 0);
        const lines = params.map(
          (p) => `${p.marker} ${p.seriesName}: ${formatTokens(p.value)}`,
        );
        return `<strong>${header}</strong><br/>${lines.join('<br/>')}<br/>Total: <strong>${formatTokens(total)}</strong>`;
      },
    },
    grid: { left: 10, right: 20, top: 10, bottom: 10, containLabel: true },
    xAxis: {
      type: 'value' as const,
      axisLabel: { formatter: (v: number) => formatTokens(v), fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.04)' } },
    },
    yAxis: {
      type: 'category' as const,
      data: models,
      axisLabel: { fontSize: 10 },
      axisTick: { show: false },
      axisLine: { show: false },
    },
    series: [
      {
        name: 'Input',
        type: 'bar' as const,
        stack: 'tokens',
        data: props.byModel.map((m) => m.inputTokens),
        itemStyle: { color: '#60a5fa', borderRadius: 0 },
        barMaxWidth: 22,
      },
      {
        name: 'Output',
        type: 'bar' as const,
        stack: 'tokens',
        data: outputByModel.value,
        itemStyle: { color: '#a78bfa', borderRadius: 0 },
        barMaxWidth: 22,
      },
      {
        name: 'Cache Read',
        type: 'bar' as const,
        stack: 'tokens',
        data: props.byModel.map((m) => m.cacheReadTokens),
        itemStyle: { color: '#4ade80', borderRadius: 0 },
        barMaxWidth: 22,
      },
      {
        name: 'Cache Create',
        type: 'bar' as const,
        stack: 'tokens',
        data: props.byModel.map((m) => m.cacheCreationTokens),
        itemStyle: { color: '#fb923c', borderRadius: [0, 3, 3, 0] },
        barMaxWidth: 22,
      },
    ],
  };
});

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
    flex-wrap: wrap;
    gap: $space-2;
  }

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
  }

  &__legend {
    display: flex;
    gap: $space-3;
    flex-wrap: wrap;
  }

  &__legend-item {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: $font-xs;
    color: var(--color-text-secondary);
  }

  &__legend-dot {
    width: 8px;
    height: 8px;
    border-radius: $radius-full;
  }

  &__canvas {
    width: 100%;
    height: 240px;
  }
}
</style>
