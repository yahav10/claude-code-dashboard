<template>
  <div class="path-picker">
    <div class="path-picker__field">
      <input
        v-model="internalValue"
        class="path-picker__input"
        :placeholder="placeholder"
        type="text"
        @input="emit('update:modelValue', internalValue)"
        @keydown.enter="emit('update:modelValue', internalValue)"
      />
      <button type="button" class="path-picker__browse" @click="openBrowser" title="Browse folders">
        <FolderOpen :size="16" />
      </button>
    </div>

    <Teleport to="body">
      <Transition name="path-picker-overlay">
        <div v-if="showBrowser" class="path-picker__overlay" @click.self="showBrowser = false">
          <div class="path-picker__dialog">
            <div class="path-picker__dialog-header">
              <FolderOpen :size="18" />
              <h3 class="path-picker__dialog-title">Select Project Folder</h3>
              <button class="path-picker__dialog-close" @click="showBrowser = false">
                <X :size="16" />
              </button>
            </div>

            <div class="path-picker__breadcrumb">
              <button
                v-for="(segment, i) in breadcrumbs"
                :key="i"
                class="path-picker__breadcrumb-item"
                @click="navigateTo(segment.path)"
              >
                {{ segment.label }}
                <ChevronRight v-if="i < breadcrumbs.length - 1" :size="12" />
              </button>
            </div>

            <div v-if="loading" class="path-picker__loading">
              <Loader2 :size="16" class="path-picker__spinner" />
              Loading...
            </div>

            <div v-else-if="errorMsg" class="path-picker__error">
              {{ errorMsg }}
            </div>

            <div v-else class="path-picker__list">
              <button
                v-if="parentPath"
                class="path-picker__item path-picker__item--parent"
                @click="navigateTo(parentPath)"
              >
                <CornerLeftUp :size="14" />
                <span>..</span>
              </button>
              <button
                v-for="dir in directories"
                :key="dir.path"
                class="path-picker__item"
                @click="navigateTo(dir.path)"
                @dblclick="selectPath(dir.path)"
              >
                <Folder :size="14" />
                <span>{{ dir.name }}</span>
              </button>
              <div v-if="directories.length === 0 && !parentPath" class="path-picker__empty">
                No subdirectories found
              </div>
            </div>

            <div class="path-picker__dialog-footer">
              <span class="path-picker__current-path" :title="currentPath">{{ currentPath }}</span>
              <div class="path-picker__dialog-actions">
                <button class="path-picker__dialog-btn path-picker__dialog-btn--cancel" @click="showBrowser = false">
                  Cancel
                </button>
                <button class="path-picker__dialog-btn path-picker__dialog-btn--select" @click="selectPath(currentPath)">
                  Select This Folder
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { FolderOpen, X, ChevronRight, Folder, CornerLeftUp, Loader2 } from 'lucide-vue-next';
import { apiGet } from '../composables/useApi';

interface BrowseEntry {
  name: string;
  path: string;
}

interface BrowseResponse {
  current: string;
  parent: string | null;
  directories: BrowseEntry[];
}

const props = defineProps<{
  modelValue: string;
  placeholder?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const internalValue = ref(props.modelValue);
const showBrowser = ref(false);
const loading = ref(false);
const errorMsg = ref('');
const currentPath = ref('');
const parentPath = ref<string | null>(null);
const directories = ref<BrowseEntry[]>([]);

watch(
  () => props.modelValue,
  (v) => {
    internalValue.value = v;
  },
);

const breadcrumbs = computed(() => {
  if (!currentPath.value) return [];
  const segments = currentPath.value.split('/').filter(Boolean);
  return segments.map((seg, i) => ({
    label: i === 0 ? '/' + seg : seg,
    path: '/' + segments.slice(0, i + 1).join('/'),
  }));
});

async function fetchDirectory(path: string) {
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await apiGet<BrowseResponse>(`/api/browse?path=${encodeURIComponent(path)}`);
    currentPath.value = res.current;
    parentPath.value = res.parent;
    directories.value = res.directories;
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : 'Failed to browse directory';
  } finally {
    loading.value = false;
  }
}

function openBrowser() {
  showBrowser.value = true;
  const startPath = internalValue.value.trim() || '~';
  fetchDirectory(startPath);
}

function navigateTo(path: string) {
  fetchDirectory(path);
}

function selectPath(path: string) {
  internalValue.value = path;
  emit('update:modelValue', path);
  showBrowser.value = false;
}
</script>

<style lang="scss" scoped>
.path-picker {
  &__field {
    display: flex;
    align-items: stretch;
    gap: 0;
  }

  &__input {
    flex: 1;
    padding: $space-2 $space-3;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md 0 0 $radius-md;
    color: var(--color-text-primary);
    font-size: $font-sm;
    font-family: 'JetBrains Mono', monospace;
    @include transition(border-color);

    &:focus {
      outline: none;
      border-color: var(--color-accent-blue);
    }
  }

  &__browse {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 $space-3;
    background: var(--color-accent-purple);
    color: #000;
    border: 1px solid var(--color-accent-purple);
    border-left: none;
    border-radius: 0 $radius-md $radius-md 0;
    cursor: pointer;
    @include transition(opacity);

    &:hover {
      opacity: 0.85;
    }
  }

  &__overlay {
    position: fixed;
    inset: 0;
    z-index: $z-modal;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(4px);
    padding: $space-4;
  }

  &__dialog {
    @include glass;
    width: 90%;
    max-width: 520px;
    max-height: 70vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  &__dialog-header {
    display: flex;
    align-items: center;
    gap: $space-2;
    padding: $space-4;
    border-bottom: 1px solid var(--color-border-primary);
    color: var(--color-accent-purple);
  }

  &__dialog-title {
    flex: 1;
    font-size: $font-md;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    margin: 0;
  }

  &__dialog-close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    background: transparent;
    border: none;
    border-radius: $radius-sm;
    color: var(--color-text-tertiary);
    cursor: pointer;
    @include transition(background, color);

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }
  }

  &__breadcrumb {
    display: flex;
    align-items: center;
    gap: 0;
    padding: $space-2 $space-4;
    background: var(--color-bg-tertiary);
    border-bottom: 1px solid var(--color-border-secondary);
    overflow-x: auto;
    @include custom-scrollbar;
  }

  &__breadcrumb-item {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 2px $space-1;
    border: none;
    background: transparent;
    color: var(--color-text-tertiary);
    font-size: $font-xs;
    font-family: 'JetBrains Mono', monospace;
    cursor: pointer;
    white-space: nowrap;
    border-radius: $radius-sm;
    @include transition(color, background);

    &:hover {
      color: var(--color-accent-blue);
      background: var(--color-bg-hover);
    }

    &:last-child {
      color: var(--color-text-primary);
      font-weight: $font-weight-medium;
    }
  }

  &__loading,
  &__error,
  &__empty {
    padding: $space-6;
    text-align: center;
    color: var(--color-text-tertiary);
    font-size: $font-sm;
  }

  &__loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: $space-2;
  }

  &__spinner {
    animation: spin 0.8s linear infinite;
  }

  &__error {
    color: var(--color-accent-red);
  }

  &__list {
    flex: 1;
    overflow-y: auto;
    padding: $space-2;
    @include custom-scrollbar;
  }

  &__item {
    display: flex;
    align-items: center;
    gap: $space-2;
    width: 100%;
    padding: $space-2 $space-3;
    background: transparent;
    border: none;
    border-radius: $radius-sm;
    color: var(--color-text-secondary);
    font-size: $font-sm;
    text-align: left;
    cursor: pointer;
    @include transition(background, color);

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    &--parent {
      color: var(--color-text-tertiary);
      font-style: italic;
    }
  }

  &__dialog-footer {
    display: flex;
    align-items: center;
    gap: $space-3;
    padding: $space-3 $space-4;
    border-top: 1px solid var(--color-border-primary);
  }

  &__current-path {
    flex: 1;
    font-size: $font-xs;
    font-family: 'JetBrains Mono', monospace;
    color: var(--color-text-tertiary);
    @include truncate;
  }

  &__dialog-actions {
    display: flex;
    gap: $space-2;
    flex-shrink: 0;
  }

  &__dialog-btn {
    padding: $space-2 $space-4;
    border-radius: $radius-md;
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    cursor: pointer;
    @include transition(background, opacity);

    &--cancel {
      background: transparent;
      border: 1px solid var(--color-border-secondary);
      color: var(--color-text-secondary);

      &:hover {
        background: var(--color-bg-hover);
        color: var(--color-text-primary);
      }
    }

    &--select {
      background: var(--color-accent-purple);
      color: #000;
      border: 1px solid transparent;
      font-weight: $font-weight-semibold;

      &:hover {
        opacity: 0.9;
      }
    }
  }
}

// Overlay transition
.path-picker-overlay-enter-active {
  transition: opacity 200ms ease;
}
.path-picker-overlay-leave-active {
  transition: opacity 150ms ease;
}
.path-picker-overlay-enter-from,
.path-picker-overlay-leave-to {
  opacity: 0;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
