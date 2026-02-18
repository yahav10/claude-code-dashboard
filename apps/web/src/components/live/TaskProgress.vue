<template>
  <div class="task-progress">
    <h3 class="task-progress__title">Task Progress</h3>
    <div v-if="tasks.length === 0" class="task-progress__empty">
      No active tasks
    </div>
    <div v-else class="task-progress__list">
      <div
        v-for="(task, i) in tasks"
        :key="i"
        class="task-progress__item"
        :class="`task-progress__item--${task.status}`"
      >
        <span class="task-progress__icon">
          <span v-if="task.status === 'completed'">&#10003;</span>
          <span v-else-if="task.status === 'in_progress'" class="task-progress__spinner"></span>
          <span v-else>&#9675;</span>
        </span>
        <span class="task-progress__text">{{ task.content }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Task {
  content: string;
  status: 'pending' | 'in_progress' | 'completed';
}

defineProps<{ tasks: Task[] }>();
</script>

<style lang="scss" scoped>
.task-progress {
  @include card;
  padding: $space-4;

  &__title {
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-bottom: $space-3;
  }

  &__empty {
    font-size: $font-sm;
    color: var(--color-text-tertiary);
    text-align: center;
    padding: $space-4;
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: $space-2;
    max-height: 300px;
    overflow-y: auto;
    @include custom-scrollbar;
  }

  &__item {
    display: flex;
    align-items: flex-start;
    gap: $space-2;
    padding: $space-1 0;
    font-size: $font-sm;

    &--completed {
      .task-progress__text {
        color: var(--color-text-tertiary);
        text-decoration: line-through;
      }
      .task-progress__icon {
        color: #4ade80;
      }
    }

    &--in_progress {
      .task-progress__text {
        color: var(--color-text-primary);
        font-weight: $font-weight-medium;
      }
      .task-progress__icon {
        color: var(--color-accent-blue);
      }
    }

    &--pending {
      .task-progress__text {
        color: var(--color-text-secondary);
      }
      .task-progress__icon {
        color: var(--color-text-tertiary);
      }
    }
  }

  &__icon {
    flex-shrink: 0;
    width: 18px;
    text-align: center;
    font-size: $font-sm;
  }

  &__spinner {
    display: inline-block;
    width: 12px;
    height: 12px;
    border: 2px solid var(--color-border-primary);
    border-top-color: var(--color-accent-blue);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  &__text {
    line-height: 1.4;
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
