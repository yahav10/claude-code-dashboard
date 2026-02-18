<template>
  <div v-if="sessions.length > 1" class="session-picker">
    <h3 class="session-picker__title">Active Sessions</h3>
    <div class="session-picker__grid">
      <button
        v-for="s in sessions"
        :key="s.sessionId"
        class="session-picker__card"
        :class="{ 'session-picker__card--selected': s.sessionId === selected }"
        @click="$emit('select', s.sessionId)"
      >
        <div class="session-picker__project">{{ formatProject(s.projectPath) }}</div>
        <div class="session-picker__meta">
          <span class="session-picker__badge" :class="`session-picker__badge--${s.state}`">
            {{ s.state }}
          </span>
          <span>{{ s.messageCount }} msgs</span>
          <span>${{ s.costUsd.toFixed(4) }}</span>
        </div>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
interface LiveSession {
  sessionId: string;
  projectPath: string;
  state: 'active' | 'idle' | 'ended';
  messageCount: number;
  tokenCount: number;
  costUsd: number;
}

defineProps<{
  sessions: LiveSession[];
  selected: string | null;
}>();

defineEmits<{ select: [sessionId: string] }>();

function formatProject(path: string) {
  if (!path) return 'Unknown';
  return path.split('/').pop() || path;
}
</script>

<style lang="scss" scoped>
.session-picker {
  @include card;
  padding: $space-4;

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-3;
  }

  &__grid {
    display: flex;
    gap: $space-3;
    flex-wrap: wrap;
  }

  &__card {
    flex: 1;
    min-width: 200px;
    padding: $space-3;
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    cursor: pointer;
    text-align: left;
    @include transition(border-color, background);

    &:hover {
      background: var(--color-bg-hover);
    }

    &--selected {
      border-color: var(--color-accent-blue);
      background: rgba(96, 165, 250, 0.05);
    }
  }

  &__project {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-2;
  }

  &__meta {
    display: flex;
    gap: $space-2;
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    align-items: center;
  }

  &__badge {
    padding: 1px $space-1;
    border-radius: $radius-sm;
    font-weight: $font-weight-medium;

    &--active {
      background: rgba(74, 222, 128, 0.15);
      color: #4ade80;
    }

    &--idle {
      background: rgba(251, 146, 60, 0.15);
      color: #fb923c;
    }

    &--ended {
      background: var(--color-bg-tertiary);
      color: var(--color-text-tertiary);
    }
  }
}
</style>
