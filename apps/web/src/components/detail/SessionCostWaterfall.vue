<template>
  <div class="cost-waterfall">
    <h3 class="cost-waterfall__title">Cost Breakdown</h3>
    <div class="cost-waterfall__summary">
      <div class="cost-waterfall__stat">
        <span class="cost-waterfall__label">Total</span>
        <span class="cost-waterfall__value">{{ formatCost(totalCost) }}</span>
      </div>
      <div class="cost-waterfall__stat">
        <span class="cost-waterfall__label">Input Tokens</span>
        <span class="cost-waterfall__value">{{ formatTokens(totalInputTokens) }}</span>
      </div>
      <div class="cost-waterfall__stat">
        <span class="cost-waterfall__label">Output Tokens</span>
        <span class="cost-waterfall__value">{{ formatTokens(totalOutputTokens) }}</span>
      </div>
    </div>
    <div ref="chartRef" class="cost-waterfall__chart"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  messages: Array<Record<string, unknown>>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const assistantMessages = computed(() =>
  props.messages.filter((m) => m.type === 'assistant' && (m.costUsd as number) > 0),
);

const totalCost = computed(() =>
  assistantMessages.value.reduce((s, m) => s + ((m.costUsd as number) || 0), 0),
);

const totalInputTokens = computed(() =>
  assistantMessages.value.reduce((s, m) => s + ((m.inputTokens as number) || 0) + ((m.cacheReadTokens as number) || 0) + ((m.cacheCreationTokens as number) || 0), 0),
);

const totalOutputTokens = computed(() =>
  assistantMessages.value.reduce((s, m) => s + ((m.outputTokens as number) || 0), 0),
);

const MODEL_COLORS: Record<string, string> = {
  'claude-opus-4-6': '#f87171',
  'claude-sonnet-4-5': '#a78bfa',
  'claude-haiku-4-5': '#4ade80',
};

function modelColor(model: string): string {
  for (const [key, color] of Object.entries(MODEL_COLORS)) {
    if (model?.includes(key)) return color;
  }
  return '#60a5fa';
}

const chartOptions = computed(() => {
  const msgs = assistantMessages.value;
  let cumulative = 0;

  return {
    tooltip: {
      trigger: 'axis' as const,
      formatter: (params: Array<{ dataIndex: number }>) => {
        const i = params[0]?.dataIndex;
        if (i === undefined) return '';
        const m = msgs[i];
        return `${m.model || 'unknown'}<br/>Cost: $${((m.costUsd as number) || 0).toFixed(4)}<br/>Cumulative: $${((m.cumulativeCost as number) || cumulative).toFixed(4)}`;
      },
    },
    grid: { left: 60, right: 20, top: 10, bottom: 30 },
    xAxis: {
      type: 'category' as const,
      data: msgs.map((_, i) => `#${i + 1}`),
      axisLabel: { fontSize: 10 },
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { formatter: (v: number) => `$${v.toFixed(3)}` },
    },
    series: [{
      type: 'bar' as const,
      data: msgs.map((m) => {
        cumulative += (m.costUsd as number) || 0;
        return {
          value: (m.costUsd as number) || 0,
          itemStyle: { color: modelColor((m.model as string) || '') },
        };
      }),
    }],
  };
});

useEChart(chartRef, chartOptions);

function formatCost(usd: number) {
  return usd < 1 ? `$${usd.toFixed(4)}` : `$${usd.toFixed(2)}`;
}

function formatTokens(n: number): string {
  if (!n) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
</script>

<style lang="scss" scoped>
.cost-waterfall {
  @include card;
  padding: $space-4;

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-3;
  }

  &__summary {
    display: flex;
    gap: $space-6;
    margin-bottom: $space-4;
  }

  &__stat {
    display: flex;
    flex-direction: column;
    gap: $space-1;
  }

  &__label {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
  }

  &__value {
    font-size: $font-base;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
  }

  &__chart {
    width: 100%;
    height: 240px;
  }
}
</style>
