<template>
  <div class="top-sessions">
    <div class="top-sessions__header">
      <h3 class="top-sessions__title">Top Sessions by Cost</h3>
      <router-link to="/sessions" class="top-sessions__view-all">View All</router-link>
    </div>
    <div v-if="sessions.length === 0" class="top-sessions__empty">
      No sessions available
    </div>
    <div v-for="session in sessions" :key="session.id" class="top-sessions__item" @click="goToSession(session.id)">
      <div class="top-sessions__info">
        <span class="top-sessions__rank">#{{ session.rank }}</span>
        <div class="top-sessions__details">
          <span class="top-sessions__name">{{ formatProject(session.projectPath) }}</span>
          <span class="top-sessions__meta">
            {{ session.totalInputTokens.toLocaleString() }} Tokens
            <template v-if="session.durationMs">&middot; {{ formatDuration(session.durationMs) }}</template>
          </span>
        </div>
      </div>
      <div class="top-sessions__right">
        <span class="top-sessions__cost">${{ session.totalCostUsd.toFixed(session.totalCostUsd < 1 ? 3 : 2) }}</span>
        <span class="top-sessions__cache-badge" :class="session.totalCacheReadTokens > 0 ? 'top-sessions__cache-badge--hit' : 'top-sessions__cache-badge--miss'">
          {{ session.totalCacheReadTokens > 0 ? 'Cache hit' : 'Cache miss' }}
          ({{ primaryModel(session.modelsUsed) }})
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import { useSessionsStore } from '../../stores/sessions';

const sessionsStore = useSessionsStore();
const { items } = storeToRefs(sessionsStore);
const router = useRouter();

const sessions = computed(() =>
  [...items.value]
    .sort((a, b) => b.totalCostUsd - a.totalCostUsd)
    .slice(0, 5)
    .map((s, i) => ({ ...s, rank: i + 1 })),
);

function goToSession(id: string) {
  router.push(`/sessions/${id}`);
}

function formatProject(path: string) {
  if (!path) return 'Unknown';
  const parts = path.split('/');
  return parts[parts.length - 1] || path;
}

function formatDuration(ms: number) {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${s % 60}s`;
}

function primaryModel(models: string[]) {
  if (!models || models.length === 0) return 'Unknown';
  const name = models[0];
  if (name.includes('sonnet')) return 'Sonnet';
  if (name.includes('opus')) return 'Opus';
  if (name.includes('haiku')) return 'Haiku';
  return name.split('-')[0];
}

onMounted(() => {
  if (items.value.length === 0) {
    sessionsStore.fetch({ sort: 'totalCostUsd', order: 'desc', limit: 10 });
  }
});
</script>

<style lang="scss" scoped>
.top-sessions {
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

  &__view-all {
    font-size: $font-sm;
    color: var(--color-accent-blue);
    text-decoration: none;
    font-weight: $font-weight-medium;

    &:hover {
      text-decoration: underline;
    }
  }

  &__empty {
    text-align: center;
    padding: $space-6;
    color: var(--color-text-tertiary);
    font-size: $font-sm;
  }

  &__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: $space-3;
    border-bottom: 1px solid var(--color-border-secondary);
    cursor: pointer;
    @include transition(background);

    &:last-child {
      border-bottom: none;
    }

    &:hover {
      background: var(--color-bg-hover);
    }
  }

  &__info {
    display: flex;
    align-items: center;
    gap: $space-3;
    min-width: 0;
  }

  &__rank {
    font-size: $font-xs;
    font-weight: $font-weight-bold;
    color: var(--color-text-tertiary);
    min-width: 28px;
  }

  &__details {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  &__name {
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    color: var(--color-text-primary);
    @include truncate;
  }

  &__meta {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
  }

  &__right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    flex-shrink: 0;
  }

  &__cost {
    font-size: $font-sm;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    font-variant-numeric: tabular-nums;
  }

  &__cache-badge {
    font-size: 10px;
    font-weight: $font-weight-medium;

    &--hit {
      color: var(--color-accent-green);
    }

    &--miss {
      color: var(--color-accent-red);
    }
  }
}
</style>
