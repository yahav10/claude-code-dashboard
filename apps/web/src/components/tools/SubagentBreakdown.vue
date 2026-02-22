<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Subagent Types</h3>
    <div v-if="subagents.length === 0" class="chart-card__empty">
      No subagent (Task) invocations detected
    </div>
    <div v-else ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  subagents: Array<{ name: string; invocationCount: number; sessionCount: number }>;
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

const sorted = computed(() =>
  [...props.subagents].sort((a, b) => b.invocationCount - a.invocationCount),
);

const chartOptions = computed(() => {
  const c = palette.value;
  return {
    tooltip: {
      trigger: 'axis' as const,
      axisPointer: { type: 'shadow' as const },
      formatter: (params: any) => {
        const p = Array.isArray(params) ? params[0] : params;
        const item = sorted.value[p.dataIndex];
        if (!item) return '';
        return `<strong>${item.name}</strong><br/>` +
          `${item.invocationCount.toLocaleString()} invocations<br/>` +
          `${item.sessionCount} sessions`;
      },
    },
    grid: { left: 10, right: 50, top: 8, bottom: 8, containLabel: true },
    xAxis: {
      type: 'value' as const,
      splitLine: { show: false },
      axisLabel: {
        formatter: (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)),
        color: textSecondary.value,
      },
    },
    yAxis: {
      type: 'category' as const,
      data: sorted.value.map((d) => d.name),
      axisLabel: { fontSize: 12, color: textSecondary.value },
      axisTick: { show: false },
      axisLine: { show: false },
    },
    series: [
      {
        type: 'bar' as const,
        data: sorted.value.map((d, i) => ({
          value: d.invocationCount,
          itemStyle: {
            color: c[i % c.length],
            borderRadius: [0, 4, 4, 0],
          },
        })),
        barMaxWidth: 22,
        barCategoryGap: '30%',
        label: {
          show: true,
          position: 'right' as const,
          formatter: (p: any) => Number(p.value).toLocaleString(),
          fontSize: 11,
          color: textColor.value,
        },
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

  &__empty {
    font-size: $font-sm;
    color: var(--color-text-tertiary);
    padding: $space-4 0;
  }
}
</style>
