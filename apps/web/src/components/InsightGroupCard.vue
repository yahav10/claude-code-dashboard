<template>
  <div class="insight-group" :class="`insight-group--${group.severity}`">
    <div class="insight-group__header" @click="expanded = !expanded">
      <div class="insight-group__meta">
        <span class="insight-group__badge" :class="`insight-group__badge--${group.severity}`">
          {{ group.severity }}
        </span>
        <span class="insight-group__category">{{ group.category }}</span>
      </div>
      <div class="insight-group__actions">
        <div class="insight-group__impact">
          <span class="insight-group__impact-value">{{ group.insights.length }} Sessions</span>
          <span class="insight-group__impact-label">IMPACT VOLUME</span>
        </div>
        <span class="insight-group__chevron" :class="{ 'insight-group__chevron--open': expanded }">&#9662;</span>
      </div>
    </div>

    <div class="insight-group__body">
      <div class="insight-group__title-row">
        <h3 class="insight-group__title">{{ group.title }}</h3>
        <span class="insight-group__count">
          {{ group.insights.length }} session{{ group.insights.length !== 1 ? 's' : '' }}
        </span>
      </div>

      <div class="insight-group__recommendation">
        <strong class="insight-group__recommendation-label">Recommendation:</strong>
        <p class="insight-group__recommendation-text">{{ group.recommendation }}</p>
      </div>
    </div>

    <div v-if="expanded" class="insight-group__sessions">
      <div class="insight-group__panels">
        <!-- Left panel: recommendation detail -->
        <div class="insight-group__detail-panel">
          <div class="insight-group__detail-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
            </svg>
          </div>
          <p class="insight-group__detail-desc">{{ group.insights[0]?.description || 'No description available.' }}</p>
          <div class="insight-group__detail-stats">
            <div class="insight-group__detail-stat">
              <span class="insight-group__detail-stat-value">{{ group.insights.length }}</span>
              <span class="insight-group__detail-stat-label">Affected</span>
            </div>
            <div class="insight-group__detail-stat">
              <span class="insight-group__detail-stat-value">{{ group.severity }}</span>
              <span class="insight-group__detail-stat-label">Severity</span>
            </div>
          </div>
        </div>

        <!-- Right panel: session table -->
        <div class="insight-group__table-panel">
          <div class="insight-group__table-wrap">
            <table class="insight-group__table">
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Detail</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="insight in displayed" :key="insight.id">
                  <td class="insight-group__cell-session">
                    {{ insight.sessionId?.slice(0, 8) ?? '—' }}...
                  </td>
                  <td class="insight-group__cell-metric">{{ formatMetric(insight) }}</td>
                  <td class="insight-group__cell-action">
                    <router-link
                      v-if="insight.sessionId"
                      :to="{ name: 'session-detail', params: { id: insight.sessionId } }"
                      class="insight-group__link"
                    >
                      View &rarr;
                    </router-link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <button
            v-if="group.insights.length > INITIAL_SHOW"
            class="insight-group__show-more"
            @click.stop="showAll = !showAll"
          >
            {{ showAll ? 'Show less' : `Show all ${group.insights.length} sessions` }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

interface Insight {
  id: string;
  rule: string;
  severity: 'info' | 'warning' | 'critical';
  category: string;
  sessionId: string | null;
  title: string;
  description: string;
  recommendation: string;
  data: Record<string, unknown>;
}

interface InsightGroup {
  rule: string;
  title: string;
  severity: 'info' | 'warning' | 'critical';
  category: string;
  recommendation: string;
  insights: Insight[];
}

const INITIAL_SHOW = 5;

const props = defineProps<{ group: InsightGroup }>();

const expanded = ref(false);
const showAll = ref(false);

const displayed = computed(() => {
  if (showAll.value) return props.group.insights;
  return props.group.insights.slice(0, INITIAL_SHOW);
});

function formatMetric(insight: Insight): string {
  const d = insight.data;
  switch (insight.rule) {
    case 'cost-spike':
      return `$${Number(d.sessionCost).toFixed(2)} (${Number(d.ratio).toFixed(1)}x avg)`;
    case 'token-waste':
      return `$${Number(d.costPerMessage).toFixed(2)}/msg`;
    case 'large-output':
      return `${Number(d.outputTokens).toLocaleString()} output tokens`;
    case 'cache-miss-rate':
    case 'context-bloat':
      return `${(Number(d.cacheHitRate) * 100).toFixed(0)}% cache hit`;
    case 'error-cascade':
      return `${d.errorCount} errors (${(Number(d.errorRate) * 100).toFixed(0)}%)`;
    case 'tool-loop':
      return `${d.toolName} \u00d7${d.count}`;
    case 'idle-session':
      return `${Number(d.durationHours).toFixed(1)}h, ${Number(d.messagesPerHour).toFixed(1)} msg/h`;
    case 'abandoned-session':
      return `${d.messageCount} messages`;
    case 'model-mismatch': {
      const models = d.modelsUsed;
      return Array.isArray(models) ? models.join(', ') : String(models);
    }
    default:
      return insight.description;
  }
}
</script>

<style lang="scss" scoped>
.insight-group {
  @include card;
  display: flex;
  flex-direction: column;
  border-left: 3px solid var(--color-border-primary);
  overflow: hidden;

  &--critical {
    border-left-color: var(--color-error);
  }
  &--warning {
    border-left-color: var(--color-warning);
  }
  &--info {
    border-left-color: var(--color-info);
  }

  // ── Header ──
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: $space-3 $space-4;
    cursor: pointer;
    user-select: none;

    &:hover {
      background: var(--color-bg-hover);
    }
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: $space-2;
  }

  &__badge {
    display: inline-block;
    padding: 2px $space-2;
    border-radius: $radius-sm;
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    text-transform: uppercase;
    letter-spacing: 0.05em;

    &--critical {
      background: rgba(239, 68, 68, 0.15);
      color: var(--color-error);
    }
    &--warning {
      background: rgba(234, 179, 8, 0.15);
      color: var(--color-warning);
    }
    &--info {
      background: rgba(59, 130, 246, 0.15);
      color: var(--color-info);
    }
  }

  &__category {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: $space-4;
  }

  &__impact {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 1px;
  }

  &__impact-value {
    font-size: $font-sm;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
  }

  &__impact-label {
    font-size: 9px;
    font-weight: $font-weight-semibold;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  &__chevron {
    font-size: $font-sm;
    color: var(--color-text-tertiary);
    @include transition(transform);

    &--open {
      transform: rotate(180deg);
    }
  }

  // ── Body ──
  &__body {
    padding: 0 $space-4 $space-3;
  }

  &__title-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: $space-3;
    margin-bottom: $space-3;
  }

  &__title {
    font-size: $font-base;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
  }

  &__count {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    white-space: nowrap;
    background: var(--color-bg-hover);
    padding: 2px $space-2;
    border-radius: $radius-full;
    flex-shrink: 0;
  }

  &__recommendation {
    background: var(--color-bg-tertiary);
    border-radius: $radius-md;
    padding: $space-3;
  }

  &__recommendation-label {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  &__recommendation-text {
    font-size: $font-sm;
    color: var(--color-text-primary);
    margin-top: $space-1;
    line-height: 1.5;
  }

  // ── Expandable sessions ──
  &__sessions {
    border-top: 1px solid var(--color-border-primary);
    padding: $space-3 $space-4 $space-4;
  }

  &__panels {
    display: grid;
    grid-template-columns: 220px 1fr;
    gap: $space-4;

    @include mobile {
      grid-template-columns: 1fr;
    }
  }

  &__detail-panel {
    display: flex;
    flex-direction: column;
    gap: $space-3;
    padding: $space-3;
    background: var(--color-bg-tertiary);
    border-radius: $radius-md;
  }

  &__detail-icon {
    color: var(--color-text-tertiary);
  }

  &__detail-desc {
    font-size: $font-xs;
    color: var(--color-text-secondary);
    line-height: 1.5;
  }

  &__detail-stats {
    display: flex;
    gap: $space-4;
    margin-top: auto;
  }

  &__detail-stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__detail-stat-value {
    font-size: $font-sm;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    text-transform: capitalize;
  }

  &__detail-stat-label {
    font-size: 10px;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  &__table-panel {
    min-width: 0;
  }

  &__table-wrap {
    overflow-x: auto;
    @include custom-scrollbar;
  }

  &__table {
    width: 100%;
    border-collapse: collapse;
    font-size: $font-sm;

    th {
      text-align: left;
      color: var(--color-text-tertiary);
      font-size: $font-xs;
      font-weight: $font-weight-medium;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: $space-1 $space-2 $space-2;
      border-bottom: 1px solid var(--color-border-primary);
    }

    td {
      padding: $space-2;
      color: var(--color-text-secondary);
      border-bottom: 1px solid var(--color-border-primary);
    }

    tbody tr:last-child td {
      border-bottom: none;
    }

    tbody tr:hover {
      background: var(--color-bg-hover);
    }
  }

  &__cell-session {
    font-family: monospace;
    font-size: $font-xs;
    color: var(--color-text-tertiary);
  }

  &__cell-metric {
    font-weight: $font-weight-medium;
    color: var(--color-text-primary);
  }

  &__cell-action {
    text-align: right;
    white-space: nowrap;
  }

  &__link {
    font-size: $font-sm;
    color: var(--color-accent-blue);
    text-decoration: none;
    font-weight: $font-weight-medium;

    &:hover {
      text-decoration: underline;
    }
  }

  &__show-more {
    display: block;
    width: 100%;
    margin-top: $space-2;
    padding: $space-2;
    background: none;
    border: 1px dashed var(--color-border-secondary);
    border-radius: $radius-md;
    color: var(--color-accent-blue);
    font-size: $font-sm;
    cursor: pointer;
    @include transition(background);

    &:hover {
      background: var(--color-bg-hover);
    }
  }
}
</style>
