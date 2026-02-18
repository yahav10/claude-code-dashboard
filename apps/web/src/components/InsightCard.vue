<template>
  <div class="insight-card" :class="`insight-card--${insight.severity}`">
    <div class="insight-card__header">
      <span class="insight-card__badge" :class="`insight-card__badge--${insight.severity}`">
        {{ insight.severity }}
      </span>
      <span class="insight-card__category">{{ insight.category }}</span>
    </div>

    <h3 class="insight-card__title">{{ insight.title }}</h3>
    <p class="insight-card__description">{{ insight.description }}</p>

    <div class="insight-card__recommendation">
      <strong class="insight-card__recommendation-label">Recommendation:</strong>
      <p class="insight-card__recommendation-text">{{ insight.recommendation }}</p>
    </div>

    <router-link
      v-if="insight.sessionId"
      :to="{ name: 'session-detail', params: { id: insight.sessionId } }"
      class="insight-card__link"
    >
      View affected session
    </router-link>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  insight: {
    id: string;
    rule: string;
    severity: 'info' | 'warning' | 'critical';
    category: string;
    sessionId: string | null;
    title: string;
    description: string;
    recommendation: string;
    data: Record<string, unknown>;
  };
}>();
</script>

<style lang="scss" scoped>
.insight-card {
  @include card;
  padding: $space-4;
  display: flex;
  flex-direction: column;
  gap: $space-3;
  border-left: 3px solid var(--color-border-primary);

  &--critical {
    border-left-color: var(--color-error);
  }

  &--warning {
    border-left-color: var(--color-warning);
  }

  &--info {
    border-left-color: var(--color-info);
  }

  &__header {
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

  &__title {
    font-size: $font-base;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
  }

  &__description {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    line-height: 1.5;
  }

  &__recommendation {
    background: var(--color-bg-sunken);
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

  &__link {
    font-size: $font-sm;
    color: var(--color-accent-blue);
    text-decoration: none;
    font-weight: $font-weight-medium;

    &:hover {
      text-decoration: underline;
    }
  }
}
</style>
