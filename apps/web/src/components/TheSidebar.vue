<template>
  <nav class="sidebar" :class="{ 'sidebar--collapsed': collapsed }">
    <div class="sidebar__header">
      <div v-if="!collapsed" class="sidebar__brand">
        <span class="sidebar__title">CSI</span>
        <span class="sidebar__subtitle">Session Intelligence</span>
      </div>
      <button class="sidebar__toggle" @click="toggle">
        <component :is="collapsed ? ChevronRight : ChevronLeft" :size="16" />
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
          <component :is="item.icon" :size="18" />
          <span v-if="!collapsed" class="sidebar__label">{{ item.label }}</span>
        </router-link>
      </template>
    </div>

    <div class="sidebar__footer">
      <div class="sidebar__avatar">
        <UserRound :size="16" />
      </div>
      <template v-if="!collapsed">
        <div class="sidebar__user-info">
          <span class="sidebar__user-name">Local User</span>
          <span class="sidebar__user-role">localhost</span>
        </div>
        <button class="sidebar__settings-btn" @click="$router.push('/settings')">
          <Settings :size="14" />
        </button>
      </template>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue';
import { useSettingsStore } from '../stores/settings';
import {
  LayoutDashboard,
  ScrollText,
  Radio,
  BotMessageSquare,
  Coins,
  Wrench,
  Lightbulb,
  Settings,
  ChevronLeft,
  ChevronRight,
  UserRound,
} from 'lucide-vue-next';

const settings = useSettingsStore();
const collapsed = computed(() => settings.sidebarCollapsed);

function toggle() {
  settings.sidebarCollapsed = !settings.sidebarCollapsed;
}

interface NavSection {
  label?: string;
  items: Array<{ path: string; label: string; icon: Component }>;
}

const navSections: NavSection[] = [
  {
    items: [
      { path: '/', label: 'Dashboard', icon: LayoutDashboard },
      { path: '/sessions', label: 'Sessions', icon: ScrollText },
      { path: '/live', label: 'Live', icon: Radio },
      { path: '/agent', label: 'Agent', icon: BotMessageSquare },
    ],
  },
  {
    label: 'ANALYTICS',
    items: [
      { path: '/costs', label: 'Costs', icon: Coins },
      { path: '/tools', label: 'Tools', icon: Wrench },
      { path: '/insights', label: 'Insights', icon: Lightbulb },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { path: '/settings', label: 'Settings', icon: Settings },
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
