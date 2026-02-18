import { computed, type Ref } from 'vue';
import * as echarts from 'echarts/core';

export interface TimelineEvent {
  id: string;
  lane: string;
  type: string;
  startTime: string;
  endTime: string | null;
  durationMs: number;
  label: string;
  model: string | null;
  tokens: number | null;
  isError: boolean;
  parentId: string | null;
  toolName: string | null;
}

const LANES = ['User', 'Assistant', 'Tools', 'Subagents', 'Idle'];

const TYPE_COLORS: Record<string, string> = {
  human: '#60a5fa',
  assistant: '#a78bfa',
  tool_use: '#4ade80',
  tool_result: '#4ade80',
  error: '#f87171',
  idle: 'rgba(107,111,131,0.3)',
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function useTimelineChart(events: Ref<TimelineEvent[]>) {
  const options = computed<echarts.EChartsCoreOption>(() => {
    const data = events.value.map((ev) => ({
      value: [
        LANES.indexOf(ev.lane),
        new Date(ev.startTime).getTime(),
        ev.endTime
          ? new Date(ev.endTime).getTime()
          : new Date(ev.startTime).getTime() + ev.durationMs,
        ev.durationMs,
      ],
      itemStyle: {
        color: TYPE_COLORS[ev.type] || '#6b6f83',
        borderColor: ev.isError
          ? '#f87171'
          : ev.durationMs > 10000
            ? '#fb923c'
            : 'transparent',
        borderWidth: ev.isError || ev.durationMs > 10000 ? 2 : 0,
      },
      event: ev,
    }));

    return {
      tooltip: {
        trigger: 'item' as const,
        formatter: (params: Record<string, unknown>) => {
          const ev = (params as { data?: { event?: TimelineEvent } }).data
            ?.event;
          if (!ev) return '';
          const dur = formatDuration(ev.durationMs);
          let html = `<strong>${ev.label}</strong><br/>`;
          html += `Type: ${ev.type}<br/>`;
          html += `Duration: ${dur}<br/>`;
          if (ev.toolName) html += `Tool: ${ev.toolName}<br/>`;
          if (ev.model) html += `Model: ${ev.model}<br/>`;
          if (ev.tokens) html += `Tokens: ${ev.tokens.toLocaleString()}<br/>`;
          if (ev.isError)
            html += `<span style="color:#f87171">Error</span>`;
          return html;
        },
      },
      grid: {
        left: 100,
        right: 40,
        top: 20,
        bottom: 60,
        containLabel: false,
      },
      xAxis: {
        type: 'time' as const,
        axisLabel: { formatter: '{HH}:{mm}:{ss}' },
      },
      yAxis: {
        type: 'category' as const,
        data: LANES,
        inverse: true,
        axisTick: { show: false },
      },
      dataZoom: [
        {
          type: 'slider' as const,
          xAxisIndex: 0,
          bottom: 10,
          height: 20,
          filterMode: 'weakFilter' as const,
        },
        {
          type: 'inside' as const,
          xAxisIndex: 0,
          filterMode: 'weakFilter' as const,
        },
      ],
      series: [
        {
          type: 'custom' as const,
          renderItem: (
            params: { coordSys: { x: number; y: number; width: number; height: number } },
            api: {
              value: (idx: number) => number;
              coord: (val: [number, number]) => [number, number];
              size: (val: [number, number]) => [number, number];
              style: () => Record<string, unknown>;
            },
          ) => {
            const laneIndex = api.value(0);
            const startCoord = api.coord([api.value(1), laneIndex]);
            const endCoord = api.coord([api.value(2), laneIndex]);
            const barHeight = api.size([0, 1])[1] * 0.6;

            const rectShape = echarts.graphic.clipRectByRect(
              {
                x: startCoord[0],
                y: startCoord[1] - barHeight / 2,
                width: Math.max(endCoord[0] - startCoord[0], 3),
                height: barHeight,
              },
              {
                x: params.coordSys.x,
                y: params.coordSys.y,
                width: params.coordSys.width,
                height: params.coordSys.height,
              },
            );

            return (
              rectShape && {
                type: 'rect' as const,
                transition: ['shape'] as string[],
                shape: rectShape,
                style: api.style(),
              }
            );
          },
          encode: { x: [1, 2], y: 0 },
          data,
        },
      ],
    };
  });

  return { options };
}
