<template>
  <div class="skill-section">
    <h3 class="skill-section__title">Skills Used</h3>
    <div v-if="skills.length === 0" class="skill-section__empty">
      No skill invocations detected
    </div>
    <div v-else class="skill-section__chips">
      <div
        v-for="skill in skills"
        :key="skill.name"
        class="skill-section__chip"
        :style="{ borderColor: chipColor(skill.name) }"
      >
        <span class="skill-section__chip-name">{{ skill.name }}</span>
        <span class="skill-section__chip-count">{{ skill.invocationCount }}</span>
        <span class="skill-section__chip-sessions">{{ skill.sessionCount }} sessions</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  skills: Array<{ name: string; invocationCount: number; sessionCount: number }>;
}>();

const COLORS = ['#60a5fa', '#a78bfa', '#4ade80', '#fb923c', '#f87171', '#22d3ee'];

function chipColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0;
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}
</script>

<style lang="scss" scoped>
.skill-section {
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
    padding: $space-4 0;
  }

  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: $space-2;
  }

  &__chip {
    display: inline-flex;
    align-items: center;
    gap: $space-2;
    padding: $space-1 $space-3;
    border-radius: $radius-full;
    border: 1px solid;
    background: var(--color-bg-tertiary);
    font-size: $font-sm;
  }

  &__chip-name {
    color: var(--color-text-primary);
    font-weight: $font-weight-medium;
  }

  &__chip-count {
    background: var(--color-bg-active);
    color: var(--color-text-primary);
    padding: 0 $space-2;
    border-radius: $radius-full;
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    min-width: 20px;
    text-align: center;
  }

  &__chip-sessions {
    font-size: $font-xs;
    color: var(--color-text-tertiary);
  }
}
</style>
