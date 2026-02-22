<template>
  <div class="recent-sessions">
    <div class="recent-sessions__header">
      <h3 class="recent-sessions__title">Recent Sessions</h3>
      <router-link to="/sessions" class="recent-sessions__view-all">View All</router-link>
    </div>
    <table class="recent-sessions__table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Project</th>
          <th>Messages</th>
          <th>Cost</th>
          <th>Duration</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="session in sessions" :key="session.id" class="recent-sessions__row" @click="goToSession(session.id)">
          <td>{{ formatDate(session.createdAt) }}</td>
          <td class="recent-sessions__project">{{ formatProject(session.projectPath) }}</td>
          <td>{{ session.messageCount }}</td>
          <td>{{ formatCost(session.totalCostUsd) }}</td>
          <td>{{ formatDuration(session.durationMs) }}</td>
        </tr>
        <tr v-if="sessions.length === 0">
          <td colspan="5" class="recent-sessions__empty">No sessions found</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';

interface Session {
  id: string;
  createdAt: string;
  projectPath: string;
  messageCount: number;
  totalCostUsd: number;
  durationMs: number;
}

defineProps<{ sessions: Session[] }>();

const router = useRouter();

function goToSession(id: string) {
  router.push(`/sessions/${id}`);
}

function formatDate(iso: string) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function formatProject(path: string) {
  if (!path) return '-';
  const parts = path.split('/');
  return parts[parts.length - 1] || path;
}

function formatCost(usd: number) {
  return usd < 1 ? `$${usd.toFixed(4)}` : `$${usd.toFixed(2)}`;
}

function formatDuration(ms: number) {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
</script>

<style lang="scss" scoped>
.recent-sessions {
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

  &__table {
    font-size: $font-sm;

    th {
      text-align: left;
      padding: $space-2 $space-3;
      color: var(--color-text-tertiary);
      font-weight: $font-weight-medium;
      border-bottom: 1px solid var(--color-border-primary);
    }

    td {
      padding: $space-2 $space-3;
      color: var(--color-text-secondary);
      border-bottom: 1px solid var(--color-border-primary);
    }
  }

  &__row {
    cursor: pointer;
    @include transition(background);

    &:hover {
      background: var(--color-bg-hover);
    }
  }

  &__project {
    @include truncate;
    max-width: 200px;
  }

  &__empty {
    text-align: center;
    color: var(--color-text-tertiary);
    padding: $space-8 !important;
  }
}
</style>
