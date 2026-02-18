<template>
  <div class="session-header">
    <button class="session-header__back" @click="router.push('/sessions')">
      ← Back
    </button>
    <div class="session-header__info">
      <h2 class="session-header__project">{{ projectName }}</h2>
      <div class="session-header__meta">
        <span v-if="session.gitBranch" class="session-header__badge session-header__badge--branch">
          {{ session.gitBranch }}
        </span>
        <span class="session-header__stat">{{ formatDate(session.createdAt as string) }}</span>
        <span class="session-header__stat">{{ formatDuration(session.durationMs as number) }}</span>
        <span class="session-header__stat">{{ session.messageCount }} messages</span>
        <span class="session-header__stat session-header__stat--cost">{{ formatCost(session.totalCostUsd as number) }}</span>
        <span v-if="models" class="session-header__stat">{{ models }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';

const props = defineProps<{ session: Record<string, unknown> }>();
const router = useRouter();

const projectName = computed(() => {
  const p = props.session.projectPath as string;
  if (!p) return 'Unknown Project';
  return p.split('/').pop() || p;
});

const models = computed(() => {
  const m = props.session.modelsUsed as string[] | undefined;
  return m?.join(', ') || '';
});

function formatDate(iso: string) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function formatDuration(ms: number) {
  if (!ms) return '-';
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatCost(usd: number) {
  if (usd === undefined || usd === null) return '-';
  return usd < 1 ? `$${usd.toFixed(4)}` : `$${usd.toFixed(2)}`;
}
</script>

<style lang="scss" scoped>
.session-header {
  @include card;
  padding: $space-4;
  display: flex;
  align-items: flex-start;
  gap: $space-4;

  &__back {
    padding: $space-1 $space-3;
    background: transparent;
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    color: var(--color-text-secondary);
    font-size: $font-sm;
    cursor: pointer;
    white-space: nowrap;
    @include transition(background);

    &:hover {
      background: var(--color-bg-hover);
    }
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__project {
    font-size: $font-lg;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    margin-bottom: $space-2;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: $space-2 $space-4;
    align-items: center;
  }

  &__badge {
    padding: $space-1 $space-2;
    border-radius: $radius-sm;
    font-size: $font-xs;
    font-weight: $font-weight-medium;

    &--branch {
      background: rgba(96, 165, 250, 0.15);
      color: var(--color-accent-blue);
    }
  }

  &__stat {
    font-size: $font-sm;
    color: var(--color-text-tertiary);

    &--cost {
      font-weight: $font-weight-semibold;
      color: var(--color-accent-purple);
    }
  }
}
</style>
