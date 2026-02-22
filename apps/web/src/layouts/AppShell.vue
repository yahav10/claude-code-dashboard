<template>
  <div class="app-shell">
    <TheSidebar />
    <div class="app-shell__main">
      <TheHeader />
      <TheKpiBar />
      <div class="app-shell__content">
        <ErrorBoundary>
          <router-view />
        </ErrorBoundary>
      </div>
      <TheFooter />
    </div>
  </div>
</template>

<script setup lang="ts">
import TheSidebar from '../components/TheSidebar.vue';
import TheHeader from '../components/TheHeader.vue';
import TheKpiBar from '../components/TheKpiBar.vue';
import TheFooter from '../components/TheFooter.vue';
import ErrorBoundary from '../components/ErrorBoundary.vue';
</script>

<style lang="scss" scoped>
.app-shell {
  display: flex;
  height: 100vh;
  overflow: hidden;

  &__main {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
  }

  &__content {
    flex: 1;
    overflow-y: auto;
    padding: $space-4;
    @include custom-scrollbar;
  }
}
</style>
