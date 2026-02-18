<template>
  <nav class="sidebar" :class="{ 'sidebar--collapsed': collapsed }">
    <div class="sidebar__header">
      <span v-if="!collapsed" class="sidebar__title">CSI</span>
      <button class="sidebar__toggle" @click="toggle">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path v-if="collapsed" d="M6 3l5 5-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path v-else d="M10 3L5 8l5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    </div>

    <div class="sidebar__nav">
      <router-link v-for="item in navItems" :key="item.path" :to="item.path" class="sidebar__link" active-class="sidebar__link--active">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" v-html="item.icon"></svg>
        <span v-if="!collapsed" class="sidebar__label">{{ item.label }}</span>
      </router-link>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useSettingsStore } from '../stores/settings';

const settings = useSettingsStore();
const collapsed = computed(() => settings.sidebarCollapsed);

function toggle() {
  settings.sidebarCollapsed = !settings.sidebarCollapsed;
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: '<rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="11" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="2" y="11" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="11" y="11" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/>' },
  { path: '/sessions', label: 'Sessions', icon: '<path d="M3 4h12M3 9h12M3 14h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' },
  { path: '/live', label: 'Live', icon: '<circle cx="9" cy="9" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M4.5 4.5a6.36 6.36 0 010 9M13.5 4.5a6.36 6.36 0 010 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' },
  { path: '/costs', label: 'Costs', icon: '<path d="M9 2v14M5 5h6a2 2 0 010 4H6a2 2 0 000 4h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' },
  { path: '/tools', label: 'Tools', icon: '<path d="M10.5 2.5l5 5-9 9H2v-4.5l9-9z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' },
  { path: '/insights', label: 'Insights', icon: '<path d="M9 2a7 7 0 107 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M9 6v4l3 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' },
  { path: '/settings', label: 'Settings', icon: '<circle cx="9" cy="9" r="2.5" stroke="currentColor" stroke-width="1.5"/><path d="M9 1v2M9 15v2M1 9h2M15 9h2M3.3 3.3l1.4 1.4M13.3 13.3l1.4 1.4M3.3 14.7l1.4-1.4M13.3 4.7l1.4-1.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' },
];
</script>

<style lang="scss" scoped>
.sidebar {
  width: $sidebar-width;
  background: var(--color-bg-secondary);
  border-right: 1px solid var(--color-border-primary);
  display: flex;
  flex-direction: column;
  @include transition(width);
  flex-shrink: 0;
  overflow: hidden;

  &--collapsed {
    width: $sidebar-collapsed-width;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: $space-4;
    height: $header-height;
  }

  &__title {
    font-size: $font-lg;
    font-weight: $font-weight-bold;
    color: var(--color-accent-purple);
    letter-spacing: 0.05em;
  }

  &__toggle {
    padding: $space-1;
    border-radius: $radius-sm;
    color: var(--color-text-secondary);
    @include focus-ring;

    &:hover {
      background: var(--color-bg-hover);
    }
  }

  &__nav {
    display: flex;
    flex-direction: column;
    gap: $space-1;
    padding: 0 $space-2;
  }

  &__link {
    display: flex;
    align-items: center;
    gap: $space-3;
    padding: $space-2 $space-3;
    border-radius: $radius-md;
    color: var(--color-text-secondary);
    text-decoration: none;
    font-size: $font-sm;
    @include transition(background, color);
    @include focus-ring;

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
      text-decoration: none;
    }

    &--active {
      background: var(--color-bg-active);
      color: var(--color-accent-blue);
    }

    .sidebar--collapsed & {
      justify-content: center;
      padding: $space-2;
    }
  }

  &__label {
    @include truncate;
  }
}
</style>
