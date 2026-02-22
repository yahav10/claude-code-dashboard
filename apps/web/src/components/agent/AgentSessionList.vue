<template>
  <div class="session-list">
    <div class="session-list__header">
      <h3 class="session-list__title">Recent Sessions</h3>
      <button class="session-list__refresh" :disabled="loading" @click="fetchSessions">
        <svg
          width="14" height="14" viewBox="0 0 14 14" fill="none"
          :class="{ 'session-list__refresh-icon--spinning': loading }"
        >
          <path d="M1.5 7a5.5 5.5 0 019.36-3.93M12.5 7a5.5 5.5 0 01-9.36 3.93" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M11 1v3h-3M3 13v-3h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    </div>

    <div v-if="loading && sessions.length === 0" class="session-list__empty">
      Loading sessions...
    </div>

    <div v-else-if="sessions.length === 0" class="session-list__empty">
      No recent sessions found.
    </div>

    <div v-else class="session-list__items">
      <button
        v-for="session in sessions"
        :key="session.id"
        class="session-list__card"
        @click="$emit('resume', session.id)"
      >
        <div class="session-list__card-top">
          <span class="session-list__project">{{ formatProject(session.projectPath) }}</span>
          <span class="session-list__time">{{ formatRelativeTime(session.modifiedAt) }}</span>
        </div>

        <div v-if="session.firstPrompt" class="session-list__prompt">
          {{ truncate(session.firstPrompt, 100) }}
        </div>

        <div class="session-list__card-meta">
          <span v-if="session.modelsUsed.length" class="session-list__model">
            {{ shortModel(session.modelsUsed[0]) }}
          </span>
          <span class="session-list__stat">{{ session.messageCount }} msgs</span>
          <span class="session-list__stat">{{ formatTokens(session.totalInputTokens + session.totalOutputTokens) }} tokens</span>
          <span class="session-list__cost">${{ session.totalCostUsd.toFixed(4) }}</span>
          <span class="session-list__resume-label">Resume &rarr;</span>
        </div>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { apiGet } from '../../composables/useApi';

interface SessionItem {
  id: string;
  projectPath: string;
  gitBranch: string | null;
  firstPrompt: string | null;
  messageCount: number;
  createdAt: string;
  modifiedAt: string;
  durationMs: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCostUsd: number;
  toolCallCount: number;
  modelsUsed: string[];
}

defineEmits<{
  resume: [sessionId: string];
}>();

const sessions = ref<SessionItem[]>([]);
const loading = ref(false);

async function fetchSessions() {
  loading.value = true;
  try {
    const res = await apiGet<{ items: SessionItem[] }>(
      '/api/sessions?limit=10&sort=modifiedAt&order=desc',
    );
    sessions.value = res.items;
  } catch {
    /* ignore */
  } finally {
    loading.value = false;
  }
}

function formatProject(path: string): string {
  if (!path) return 'Unknown';
  const segments = path.split('/').filter(Boolean);
  return segments[segments.length - 1] || path;
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function shortModel(model: string): string {
  return model.replace(/claude-/i, '').replace(/-\d{8}$/, '').replace(/-/g, ' ');
}

function formatTokens(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(count);
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + '...';
}

onMounted(fetchSessions);
</script>

<style lang="scss" scoped>
.session-list {
  display: flex;
  flex-direction: column;
  gap: $space-3;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
  }

  &__refresh {
    padding: $space-1;
    border: none;
    background: transparent;
    color: var(--color-text-tertiary);
    cursor: pointer;
    border-radius: $radius-sm;
    display: flex;
    align-items: center;

    &:hover {
      color: var(--color-text-secondary);
      background: var(--color-bg-hover);
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }

  &__refresh-icon--spinning {
    animation: spin 0.8s linear infinite;
  }

  &__empty {
    padding: $space-4;
    text-align: center;
    color: var(--color-text-tertiary);
    font-size: $font-sm;
  }

  &__items {
    display: flex;
    flex-direction: column;
    gap: $space-2;
    max-height: 400px;
    overflow-y: auto;
    @include custom-scrollbar;
  }

  &__card {
    padding: $space-3;
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    cursor: pointer;
    text-align: left;
    width: 100%;
    @include transition(border-color, background);

    &:hover {
      border-color: var(--color-accent-blue);
      background: rgba(96, 165, 250, 0.04);

      .session-list__resume-label {
        opacity: 1;
      }
    }
  }

  &__card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: $space-1;
  }

  &__project {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
  }

  &__time {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    font-family: monospace;
  }

  &__prompt {
    font-size: $font-xs;
    color: var(--color-text-secondary);
    line-height: 1.4;
    margin-bottom: $space-2;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__card-meta {
    display: flex;
    gap: $space-2;
    align-items: center;
    font-size: $font-xs;
    color: var(--color-text-tertiary);
  }

  &__model {
    padding: 1px $space-1;
    border-radius: $radius-sm;
    background: rgba(167, 139, 250, 0.1);
    color: var(--color-text-tertiary);
    font-weight: $font-weight-medium;
  }

  &__cost {
    font-weight: $font-weight-semibold;
    color: var(--color-accent-purple);
  }

  &__resume-label {
    margin-left: auto;
    font-weight: $font-weight-medium;
    color: var(--color-accent-blue);
    opacity: 0;
    @include transition(opacity);
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
