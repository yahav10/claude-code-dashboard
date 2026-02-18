import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

export type Theme = 'dark' | 'light' | 'high-contrast';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const theme = ref<Theme>(loadFromStorage('csi-theme', 'dark'));
  const privacyMode = ref<boolean>(loadFromStorage('csi-privacy', false));
  const sidebarCollapsed = ref<boolean>(loadFromStorage('csi-sidebar-collapsed', false));

  // Sync theme to DOM
  function applyTheme(t: Theme) {
    document.documentElement.setAttribute('data-theme', t);
  }

  watch(theme, (newTheme) => {
    applyTheme(newTheme);
    localStorage.setItem('csi-theme', JSON.stringify(newTheme));
  }, { immediate: true });

  watch(privacyMode, (val) => {
    localStorage.setItem('csi-privacy', JSON.stringify(val));
  });

  watch(sidebarCollapsed, (val) => {
    localStorage.setItem('csi-sidebar-collapsed', JSON.stringify(val));
  });

  return { theme, privacyMode, sidebarCollapsed };
});
