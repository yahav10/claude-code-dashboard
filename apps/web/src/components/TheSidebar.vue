<template>
  <nav class="sidebar" :class="{ 'sidebar--collapsed': collapsed }">
    <div class="sidebar__header">
      <div v-if="!collapsed" class="sidebar__brand">
        <span class="sidebar__title">CSI</span>
        <span class="sidebar__subtitle">Session Intelligence</span>
      </div>
      <button class="sidebar__toggle" @click="toggle">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path v-if="collapsed" d="M6 3l5 5-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path v-else d="M10 3L5 8l5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    </div>

    <div class="sidebar__nav">
      <template v-for="(section, sIdx) in navSections" :key="sIdx">
        <span v-if="section.label && !collapsed" class="sidebar__section-label">{{ section.label }}</span>
        <router-link
          v-for="item in section.items"
          :key="item.path"
          :to="item.path"
          class="sidebar__link"
          active-class="sidebar__link--active"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" v-html="item.icon"></svg>
          <span v-if="!collapsed" class="sidebar__label">{{ item.label }}</span>
        </router-link>
      </template>
    </div>

    <div class="sidebar__footer">
      <div class="sidebar__avatar">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="6" r="3" stroke="currentColor" stroke-width="1.5"/>
          <path d="M2 14c0-3 2.5-5 6-5s6 2 6 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>
      <template v-if="!collapsed">
        <div class="sidebar__user-info">
          <span class="sidebar__user-name">Local User</span>
          <span class="sidebar__user-role">localhost</span>
        </div>
        <button class="sidebar__settings-btn" @click="$router.push('/settings')">
          <svg width="14" height="14" viewBox="0 0 18 18" fill="none">
            <circle cx="9" cy="9" r="2.5" stroke="currentColor" stroke-width="1.5"/>
            <path d="M9 1v2M9 15v2M1 9h2M15 9h2M3.3 3.3l1.4 1.4M13.3 13.3l1.4 1.4M3.3 14.7l1.4-1.4M13.3 4.7l1.4-1.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
        </button>
      </template>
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

interface NavSection {
  label?: string;
  items: Array<{ path: string; label: string; icon: string }>;
}

const navSections: NavSection[] = [
  {
    items: [
      { path: '/', label: 'Dashboard', icon: '<rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="11" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="2" y="11" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="11" y="11" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/>' },
      { path: '/sessions', label: 'Sessions', icon: '<path d="M3 4h12M3 9h12M3 14h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' },
      { path: '/live', label: 'Live', icon: '<circle cx="9" cy="9" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M4.5 4.5a6.36 6.36 0 010 9M13.5 4.5a6.36 6.36 0 010 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' },
      { path: '/agent', label: 'Agent', icon: '<path d="M4 4h10v8H4z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 12v3M11 12v3M2 15h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M7 7h1M10 7h1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
    ],
  },
  {
    label: 'ANALYTICS',
    items: [
      { path: '/costs', label: 'Costs', icon: '<path d="M9 2v14M5 5h6a2 2 0 010 4H6a2 2 0 000 4h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' },
      { path: '/tools', label: 'Tools', icon: '<path d="M10.5 2.5l5 5-9 9H2v-4.5l9-9z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' },
      { path: '/insights', label: 'Insights', icon: '<path d="M9 2a7 7 0 107 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M9 6v4l3 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { path: '/settings', label: 'Settings', icon: '<circle cx="9" cy="9" r="2.5" stroke="currentColor" stroke-width="1.5"/><path d="M9 1v2M9 15v2M1 9h2M15 9h2M3.3 3.3l1.4 1.4M13.3 13.3l1.4 1.4M3.3 14.7l1.4-1.4M13.3 4.7l1.4-1.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' },
    ],
  },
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
    min-height: $header-height;
  }

  &__brand {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  &__title {
    font-size: $font-lg;
    font-weight: $font-weight-bold;
    color: var(--color-accent-purple);
    letter-spacing: 0.05em;
  }

  &__subtitle {
    font-size: 10px;
    font-weight: $font-weight-semibold;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.1em;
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
    flex: 1;
  }

  &__section-label {
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    padding: $space-3 $space-3 $space-1;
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
      border-left: 3px solid var(--color-accent-purple);
    }

    .sidebar--collapsed & {
      justify-content: center;
      padding: $space-2;
    }
  }

  &__label {
    @include truncate;
  }

  // User profile footer
  &__footer {
    display: flex;
    align-items: center;
    gap: $space-3;
    padding: $space-3 $space-4;
    border-top: 1px solid var(--color-border-primary);
    flex-shrink: 0;

    .sidebar--collapsed & {
      justify-content: center;
      padding: $space-3;
    }
  }

  &__avatar {
    width: 32px;
    height: 32px;
    border-radius: $radius-full;
    background: var(--color-accent-purple);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-inverse);
    flex-shrink: 0;
  }

  &__user-info {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
    flex: 1;
  }

  &__user-name {
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    color: var(--color-text-primary);
    @include truncate;
  }

  &__user-role {
    font-size: 10px;
    color: var(--color-text-tertiary);
  }

  &__settings-btn {
    padding: $space-1;
    border-radius: $radius-sm;
    color: var(--color-text-tertiary);
    flex-shrink: 0;
    @include transition(color);

    &:hover {
      color: var(--color-text-primary);
    }
  }
}
</style>
