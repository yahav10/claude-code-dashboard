<template>
  <div class="chart-card">
    <h3 class="chart-card__title">Success vs. Error Rate</h3>
    <div class="chart-card__body">
      <div ref="chartRef" class="chart-card__canvas"></div>
      <div class="chart-card__stats">
        <div class="chart-card__stat">
          <span class="chart-card__stat-dot chart-card__stat-dot--success"></span>
          <span class="chart-card__stat-label">SUCCESS</span>
          <span class="chart-card__stat-value">{{ successCount.toLocaleString() }}</span>
        </div>
        <div class="chart-card__stat">
          <span class="chart-card__stat-dot chart-card__stat-dot--error"></span>
          <span class="chart-card__stat-label">ERRORS</span>
          <span class="chart-card__stat-value">{{ errorCount.toLocaleString() }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useEChart } from '../../composables/useEChart';

const props = defineProps<{
  data: Array<{ name: string; invocationCount: number; errorCount: number; errorRate: number }>;
}>();

const chartRef = ref<HTMLElement | null>(null);

const successColor = ref('#4ade80');
const errorColor = ref('#f87171');
const textColor = ref('#e4e6f0');

onMounted(() => {
  const style = getComputedStyle(document.documentElement);
  successColor.value = style.getPropertyValue('--color-accent-green').trim() || '#4ade80';
  errorColor.value = style.getPropertyValue('--color-accent-red').trim() || '#f87171';
  textColor.value = style.getPropertyValue('--color-text-primary').trim() || '#e4e6f0';
});

function isValid(name: string): boolean {
  return !name.includes('"') && !name.includes('=');
}

const totalInvocations = computed(() =>
  props.data.filter((d) => isValid(d.name)).reduce((sum, d) => sum + d.invocationCount, 0),
);

const errorCount = computed(() =>
  props.data.filter((d) => isValid(d.name)).reduce((sum, d) => sum + d.errorCount, 0),
);

const successCount = computed(() => totalInvocations.value - errorCount.value);

const successRate = computed(() =>
  totalInvocations.value > 0 ? ((successCount.value / totalInvocations.value) * 100).toFixed(1) : '0.0',
);

const chartOptions = computed(() => ({
  tooltip: {
    trigger: 'item' as const,
    formatter: (p: any) => `${p.name}: ${Number(p.value).toLocaleString()} (${p.percent}%)`,
  },
  series: [
    {
      type: 'pie' as const,
      radius: ['58%', '78%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: false,
      label: {
        show: true,
        position: 'center' as const,
        formatter: () => `{rate|${successRate.value}%}\n{sub|GLOBAL SUCCESS}`,
        rich: {
          rate: {
            fontSize: 28,
            fontWeight: 'bold' as const,
            color: textColor.value,
            lineHeight: 36,
          },
          sub: {
            fontSize: 10,
            color: successColor.value,
            letterSpacing: 1,
            lineHeight: 18,
          },
        },
      },
      emphasis: {
        label: { show: true },
        itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.4)' },
      },
      labelLine: { show: false },
      data: [
        { value: successCount.value, name: 'Success', itemStyle: { color: successColor.value } },
        { value: errorCount.value, name: 'Errors', itemStyle: { color: errorColor.value } },
      ],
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

  &__body {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  &__canvas {
    width: 100%;
    height: 240px;
  }

  &__stats {
    display: flex;
    gap: $space-8;
    margin-top: $space-2;
  }

  &__stat {
    display: flex;
    align-items: center;
    gap: $space-2;
  }

  &__stat-dot {
    width: 8px;
    height: 8px;
    border-radius: $radius-full;

    &--success {
      background: var(--color-accent-green);
    }

    &--error {
      background: var(--color-accent-red);
    }
  }

  &__stat-label {
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  &__stat-value {
    font-size: $font-base;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
  }
}
</style>
