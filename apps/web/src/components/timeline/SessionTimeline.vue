<template>
  <div class="session-timeline">
    <div class="session-timeline__controls">
      <button class="session-timeline__btn" @click="zoomIn">Zoom In</button>
      <button class="session-timeline__btn" @click="zoomOut">Zoom Out</button>
      <button class="session-timeline__btn" @click="resetZoom">Reset</button>
    </div>
    <div v-if="events.length === 0" class="session-timeline__empty">
      No timeline events available
    </div>
    <div v-else class="session-timeline__wrapper">
      <div ref="chartRef" class="session-timeline__chart"></div>
      <TimelineTooltip
        v-if="selectedEvent"
        :event="selectedEvent"
        :style="tooltipStyle"
        @close="selectedEvent = null"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, toRef, type CSSProperties } from 'vue';
import { useEChart } from '../../composables/useEChart';
import { useTimelineChart, type TimelineEvent } from './useTimelineChart';
import TimelineTooltip from './TimelineTooltip.vue';

const props = defineProps<{
  events: TimelineEvent[];
}>();

const eventsRef = toRef(props, 'events');
const chartRef = ref<HTMLElement | null>(null);
const selectedEvent = ref<TimelineEvent | null>(null);
const tooltipStyle = ref<CSSProperties>({});

const { options } = useTimelineChart(eventsRef);
const { getChart } = useEChart(chartRef, options);

function zoomIn() {
  const chart = getChart();
  if (!chart) return;
  chart.dispatchAction({
    type: 'dataZoom',
    dataZoomIndex: 0,
    start: 30,
    end: 70,
  });
}

function zoomOut() {
  const chart = getChart();
  if (!chart) return;
  chart.dispatchAction({
    type: 'dataZoom',
    dataZoomIndex: 0,
    start: 0,
    end: 100,
  });
}

function resetZoom() {
  const chart = getChart();
  if (!chart) return;
  chart.dispatchAction({
    type: 'dataZoom',
    dataZoomIndex: 0,
    start: 0,
    end: 100,
  });
}

// Handle chart clicks to show detail tooltip
function setupChartEvents() {
  const chart = getChart();
  if (!chart) return;
  chart.on('click', (params: Record<string, unknown>) => {
    const data = params.data as { event?: TimelineEvent } | undefined;
    if (data?.event) {
      selectedEvent.value = data.event;
      const event = params.event as { offsetX?: number; offsetY?: number } | undefined;
      tooltipStyle.value = {
        top: `${(event?.offsetY ?? 0) + 10}px`,
        left: `${(event?.offsetX ?? 0) + 10}px`,
      };
    }
  });
}

// Wait for chart to be ready, then attach events
const checkInterval = setInterval(() => {
  if (getChart()) {
    setupChartEvents();
    clearInterval(checkInterval);
  }
}, 100);

// Clean up the interval if component is unmounted before chart is ready
import { onUnmounted } from 'vue';
onUnmounted(() => {
  clearInterval(checkInterval);
});
</script>

<style lang="scss" scoped>
.session-timeline {
  @include card;
  padding: $space-4;
  display: flex;
  flex-direction: column;
  gap: $space-3;

  &__controls {
    display: flex;
    gap: $space-2;
  }

  &__btn {
    padding: $space-1 $space-3;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    color: var(--color-text-secondary);
    font-size: $font-xs;
    font-weight: $font-weight-medium;
    cursor: pointer;
    @include transition(background, color, border-color);

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
      border-color: var(--color-border-secondary);
    }
  }

  &__wrapper {
    position: relative;
  }

  &__chart {
    width: 100%;
    height: 360px;
  }

  &__empty {
    text-align: center;
    padding: $space-8;
    color: var(--color-text-tertiary);
    font-size: $font-sm;
  }
}
</style>
