<template>
  <div class="session-detail">
    <div v-if="detailStore.loading" class="session-detail__loading">
      <div class="skeleton" style="height: 100px"></div>
      <div class="skeleton" style="height: 400px"></div>
    </div>

    <div v-else-if="detailStore.error" class="session-detail__error">
      <p>Failed to load session: {{ detailStore.error }}</p>
      <button @click="loadSession">Retry</button>
    </div>

    <template v-else-if="detailStore.session">
      <SessionHeader :session="detailStore.session" />

      <div class="session-detail__tabs">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          class="session-detail__tab"
          :class="{ 'session-detail__tab--active': activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="session-detail__content">
        <MessageList v-if="activeTab === 'messages'" :messages="detailStore.messages" />

        <div v-else-if="activeTab === 'timeline'">
          <SessionTimeline :events="detailStore.timeline" />
          <router-link :to="`/sessions/${id}/timeline`" class="session-detail__link">
            Open Full-Screen Timeline &rarr;
          </router-link>
        </div>

        <SessionToolBreakdown v-else-if="activeTab === 'tools'" :messages="detailStore.messages" />

        <SessionCostWaterfall v-else-if="activeTab === 'cost'" :messages="detailStore.messages" />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useDetailStore } from '../stores/detail';
import SessionHeader from '../components/detail/SessionHeader.vue';
import MessageList from '../components/detail/MessageList.vue';
import SessionToolBreakdown from '../components/detail/SessionToolBreakdown.vue';
import SessionCostWaterfall from '../components/detail/SessionCostWaterfall.vue';
import SessionTimeline from '../components/timeline/SessionTimeline.vue';

const props = defineProps<{ id: string }>();
const detailStore = useDetailStore();

const tabs = [
  { id: 'messages', label: 'Messages' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'tools', label: 'Tools' },
  { id: 'cost', label: 'Cost' },
];

const activeTab = ref('messages');

function loadSession() {
  detailStore.fetchSession(props.id);
  detailStore.fetchTimeline(props.id);
}

onMounted(loadSession);
onUnmounted(() => detailStore.clear());
</script>

<style lang="scss" scoped>
.session-detail {
  display: flex;
  flex-direction: column;
  gap: $space-4;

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
      cursor: pointer;
    }
  }

  &__tabs {
    display: flex;
    gap: $space-1;
    border-bottom: 1px solid var(--color-border-primary);
  }

  &__tab {
    padding: $space-2 $space-4;
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    color: var(--color-text-tertiary);
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    cursor: pointer;
    @include transition(color, border-color);

    &:hover {
      color: var(--color-text-primary);
    }

    &--active {
      color: var(--color-accent-blue);
      border-bottom-color: var(--color-accent-blue);
    }
  }

  &__content {
    min-height: 300px;
  }

  &__placeholder {
    @include card;
    padding: $space-8;
    text-align: center;
    color: var(--color-text-tertiary);
  }

  &__link {
    display: inline-block;
    margin-top: $space-3;
    color: var(--color-accent-blue);
    font-weight: $font-weight-medium;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}
</style>
