<template>
  <div class="timeline-full">
    <div class="timeline-full__header">
      <router-link :to="`/sessions/${id}`" class="timeline-full__back">
        &larr; Back to Session
      </router-link>
      <h2 class="timeline-full__title">Session Timeline</h2>
    </div>
    <div v-if="detailStore.loading" class="timeline-full__loading">
      <div class="skeleton" style="height: 500px"></div>
    </div>
    <SessionTimeline
      v-else
      :events="detailStore.timeline"
      class="timeline-full__content"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useDetailStore } from '../stores/detail';
import SessionTimeline from '../components/timeline/SessionTimeline.vue';

const props = defineProps<{
  id: string;
}>();

const detailStore = useDetailStore();

onMounted(() => {
  if (detailStore.timeline.length === 0) {
    detailStore.fetchTimeline(props.id);
  }
});
</script>

<style lang="scss" scoped>
.timeline-full {
  display: flex;
  flex-direction: column;
  gap: $space-4;
  min-height: 100%;

  &__header {
    display: flex;
    align-items: center;
    gap: $space-4;
  }

  &__back {
    color: var(--color-accent-blue);
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    text-decoration: none;
    @include transition(color);

    &:hover {
      text-decoration: underline;
    }
  }

  &__title {
    font-size: $font-xl;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    margin: 0;
  }

  &__loading {
    flex: 1;
  }

  &__content {
    flex: 1;

    :deep(.session-timeline__chart) {
      height: 500px;
      min-height: 500px;
    }
  }
}
</style>
