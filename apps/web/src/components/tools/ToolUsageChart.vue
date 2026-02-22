<template>
  <div class="chart-card">
    <div class="chart-card__header">
      <h3 class="chart-card__title">Top Tools by Usage</h3>
      <span v-if="totalInvocations > 0" class="chart-card__badge">
        {{ totalInvocations.toLocaleString() }} total
      </span>
    </div>
    <div ref="chartRef" class="chart-card__canvas"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  data: Array<{ name: string; invocationCount: number }>;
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

const MAX_ITEMS = 10;

function cleanName(name: string): string {
  if (name.startsWith('mcp__plugin_')) return name.slice(12).replace(/_/g, ' ');
  if (name.startsWith('mcp__')) return name.slice(5).replace(/_/g, ' ');
  return name;
}

function isValid(name: string): boolean {
  return !name.includes('"') && !name.includes('=');
}

const totalInvocations = computed(() =>
  props.data.filter((d) => isValid(d.name)).reduce((sum, d) => sum + d.invocationCount, 0),
);

const topTools = computed(() => {
  const valid = props.data.filter((d) => isValid(d.name));
  const sorted = [...valid].sort((a, b) => b.invocationCount - a.invocationCount);
  return sorted.slice(0, MAX_ITEMS).reverse();
});

const chartOptions = computed(() => {
  const c = palette.value;
  return {
    tooltip: {
      trigger: 'axis' as const,
      axisPointer: { type: 'shadow' as const },
      formatter: (params: any) => {
        const p = Array.isArray(params) ? params[0] : params;
        return `<strong>${p.name}</strong><br/>${Number(p.value).toLocaleString()} invocations`;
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
      data: topTools.value.map((d) => cleanName(d.name)),
      axisLabel: { fontSize: 12, color: textSecondary.value },
      axisTick: { show: false },
      axisLine: { show: false },
    },
    series: [
      {
        type: 'bar' as const,
        data: topTools.value.map((d, i) => ({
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
    color: var(--color-accent-green);
    padding: 2px $space-2;
    border-radius: $radius-full;
    background: rgba(74, 222, 128, 0.12);
  }

  &__canvas {
    width: 100%;
    height: 300px;
  }
}
</style>
