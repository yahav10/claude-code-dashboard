<template>
  <div class="tools-page">
    <div class="tools-page__header">
      <div>
        <h1 class="tools-page__heading">Tools & Skills</h1>
        <p class="tools-page__subtitle">Detailed metrics for tool invocations and subagent performance.</p>
      </div>
      <div class="tools-page__time-toggle">
        <button
          v-for="range in ['24h', '7d', '30d']"
          :key="range"
          class="tools-page__time-pill"
          :class="{ 'tools-page__time-pill--active': activeRange === range }"
          @click="activeRange = range"
        >
          {{ range }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="tools-page__loading">
      <div class="skeleton" style="height: 240px"></div>
      <div class="skeleton" style="height: 240px"></div>
      <div class="skeleton" style="height: 300px"></div>
    </div>

    <template v-else-if="tools.length > 0">
      <div class="tools-page__grid">
        <ToolUsageChart :data="tools" />
        <ToolErrorRate :data="tools" />
      </div>

      <ToolFrequencyTable :data="tools" />

      <!-- Skills & Subagents Section -->
      <h2 class="tools-page__section-heading">Skills & Subagents</h2>

      <div class="tools-page__grid">
        <SkillUsageSection :skills="skills" />
        <SubagentBreakdown :subagents="subagents" />
      </div>
    </template>

    <div v-else-if="error" class="tools-page__error">
      <p>Failed to load tools data: {{ error }}</p>
      <button @click="toolsStore.fetch()">Retry</button>
    </div>

    <div v-else class="tools-page__empty">
      <p>No tool usage data available yet.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useToolsStore } from '../stores/tools';
import ToolUsageChart from '../components/tools/ToolUsageChart.vue';
import ToolErrorRate from '../components/tools/ToolErrorRate.vue';
import ToolFrequencyTable from '../components/tools/ToolFrequencyTable.vue';
import SkillUsageSection from '../components/tools/SkillUsageSection.vue';
import SubagentBreakdown from '../components/tools/SubagentBreakdown.vue';

const toolsStore = useToolsStore();
const { tools, skills, subagents, loading, error } = storeToRefs(toolsStore);
const activeRange = ref('30d');

const rangeToDays: Record<string, number> = { '24h': 1, '7d': 7, '30d': 30 };

function fetchForRange() {
  toolsStore.fetch(rangeToDays[activeRange.value] ?? 30);
}

watch(activeRange, fetchForRange);

onMounted(() => {
  fetchForRange();
});
</script>

<style lang="scss" scoped>
.tools-page {
  display: flex;
  flex-direction: column;
  gap: $space-4;

  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: $space-4;
  }

  &__heading {
    font-size: $font-2xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
  }

  &__subtitle {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    margin-top: $space-1;
  }

  &__time-toggle {
    display: flex;
    gap: 2px;
    background: var(--color-bg-tertiary);
    border-radius: $radius-full;
    padding: 2px;
    flex-shrink: 0;
  }

  &__time-pill {
    padding: $space-1 $space-3;
    border-radius: $radius-full;
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    color: var(--color-text-secondary);
    @include transition(background, color);

    &--active {
      background: var(--color-accent-blue);
      color: var(--color-text-inverse);
    }

    &:hover:not(&--active) {
      color: var(--color-text-primary);
    }
  }

  &__section-heading {
    font-size: $font-lg;
    font-weight: $font-weight-semibold;
    color: var(--color-text-primary);
    margin-top: $space-4;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: $space-4;

    @include mobile {
      grid-template-columns: 1fr;
    }
  }

  &__loading {
    display: flex;
    flex-direction: column;
    gap: $space-4;
  }

  &__error {
    @include card;
    padding: $space-8;
    text-align: center;
    color: var(--color-error);

    button {
      margin-top: $space-4;
      padding: $space-2 $space-6;
      background: var(--color-accent-blue);
      color: var(--color-text-inverse);
      border-radius: $radius-md;
    }
  }

  &__empty {
    @include card;
    padding: $space-8;
    text-align: center;
    color: var(--color-text-secondary);
  }
}
</style>
