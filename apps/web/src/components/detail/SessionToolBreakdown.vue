<template>
  <div class="tool-breakdown">
    <h3 class="tool-breakdown__title">Tool Usage</h3>
    <div ref="chartRef" class="tool-breakdown__chart"></div>
    <div v-if="toolData.length === 0" class="tool-breakdown__empty">
      No tool calls in this session
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  messages: Array<Record<string, unknown>>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const toolData = computed(() => {
  const counts = new Map<string, { total: number; errors: number }>();
  for (const msg of props.messages) {
    if (msg.type === 'tool_use' || msg.toolName) {
      const name = (msg.toolName as string) || 'unknown';
      const entry = counts.get(name) || { total: 0, errors: 0 };
      entry.total++;
      if (msg.isError) entry.errors++;
      counts.set(name, entry);
    }
  }
  return Array.from(counts.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.total - a.total);
});

const chartOptions = computed(() => ({
  tooltip: { trigger: 'axis' as const },
  grid: { left: 120, right: 20, top: 10, bottom: 30 },
  xAxis: { type: 'value' as const },
  yAxis: {
    type: 'category' as const,
    data: toolData.value.map((d) => d.name).reverse(),
    axisLabel: { width: 110, overflow: 'truncate' as const },
  },
  series: [
    {
      name: 'Success',
      type: 'bar' as const,
      stack: 'total',
      data: toolData.value.map((d) => d.total - d.errors).reverse(),
      itemStyle: { color: 'var(--color-chart-3)' },
    },
    {
      name: 'Errors',
      type: 'bar' as const,
      stack: 'total',
      data: toolData.value.map((d) => d.errors).reverse(),
      itemStyle: { color: '#f87171' },
    },
  ],
}));

useEChart(chartRef, chartOptions);
</script>

<style lang="scss" scoped>
.tool-breakdown {
  @include card;
  padding: $space-4;

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-3;
  }

  &__chart {
    width: 100%;
    height: 300px;
  }

  &__empty {
    text-align: center;
    padding: $space-6;
    color: var(--color-text-tertiary);
    font-size: $font-sm;
  }
}
</style>
