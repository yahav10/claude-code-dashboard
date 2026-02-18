import { onMounted, onUnmounted, type Ref, watch } from 'vue';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { BarChart, LineChart, PieChart, HeatmapChart, CustomChart } from 'echarts/charts';
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent,
  VisualMapComponent,
} from 'echarts/components';

echarts.use([
  CanvasRenderer,
  BarChart,
  LineChart,
  PieChart,
  HeatmapChart,
  CustomChart,
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent,
  VisualMapComponent,
]);

export function useEChart(containerRef: Ref<HTMLElement | null>, options: Ref<echarts.EChartsCoreOption>) {
  let chart: echarts.ECharts | null = null;
  let resizeObserver: ResizeObserver | null = null;

  function init() {
    if (!containerRef.value) return;

    const computedStyle = getComputedStyle(document.documentElement);
    const bgColor = computedStyle.getPropertyValue('--color-bg-elevated').trim();
    const textColor = computedStyle.getPropertyValue('--color-text-secondary').trim();
    const borderColor = computedStyle.getPropertyValue('--color-border-primary').trim();

    chart = echarts.init(containerRef.value, undefined, { renderer: 'canvas' });
    chart.setOption({
      backgroundColor: 'transparent',
      textStyle: { color: textColor, fontFamily: 'Inter, sans-serif', fontSize: 12 },
      grid: { left: 50, right: 20, top: 30, bottom: 30, containLabel: true },
      ...options.value,
    });

    resizeObserver = new ResizeObserver(() => {
      chart?.resize();
    });
    resizeObserver.observe(containerRef.value);
  }

  watch(options, (newOptions) => {
    if (chart) {
      chart.setOption(newOptions, { notMerge: true });
    }
  }, { deep: true });

  onMounted(init);

  onUnmounted(() => {
    resizeObserver?.disconnect();
    chart?.dispose();
    chart = null;
  });

  return {
    getChart: () => chart,
  };
}
