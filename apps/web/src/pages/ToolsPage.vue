<template>
  <div class="tools-page">
    <h1 class="tools-page__heading">Tools</h1>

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
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useToolsStore } from '../stores/tools';
import ToolUsageChart from '../components/tools/ToolUsageChart.vue';
import ToolErrorRate from '../components/tools/ToolErrorRate.vue';
import ToolFrequencyTable from '../components/tools/ToolFrequencyTable.vue';

const toolsStore = useToolsStore();
const { tools, loading, error } = storeToRefs(toolsStore);

onMounted(() => {
  toolsStore.fetch();
});
</script>

<style lang="scss" scoped>
.tools-page {
  display: flex;
  flex-direction: column;
  gap: $space-4;

  &__heading {
    font-size: $font-2xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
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
