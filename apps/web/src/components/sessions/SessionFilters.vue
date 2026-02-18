<template>
  <div class="session-filters">
    <div class="session-filters__row">
      <div class="session-filters__field">
        <label class="session-filters__label">Search</label>
        <input
          v-model="search"
          type="text"
          class="session-filters__input"
          placeholder="Search sessions..."
          @input="debouncedEmit"
        />
      </div>
      <div class="session-filters__field">
        <label class="session-filters__label">From</label>
        <input v-model="dateFrom" type="date" class="session-filters__input" @change="emitFilters" />
      </div>
      <div class="session-filters__field">
        <label class="session-filters__label">To</label>
        <input v-model="dateTo" type="date" class="session-filters__input" @change="emitFilters" />
      </div>
      <div class="session-filters__field">
        <label class="session-filters__label">Model</label>
        <input v-model="model" type="text" class="session-filters__input" placeholder="e.g. opus" @input="debouncedEmit" />
      </div>
      <div class="session-filters__field">
        <label class="session-filters__label">Project</label>
        <input v-model="project" type="text" class="session-filters__input" placeholder="Project name" @input="debouncedEmit" />
      </div>
      <div class="session-filters__field session-filters__field--cost">
        <label class="session-filters__label">Cost ($)</label>
        <div class="session-filters__range">
          <input v-model.number="costMin" type="number" step="0.01" min="0" class="session-filters__input session-filters__input--small" placeholder="Min" @change="emitFilters" />
          <span class="session-filters__separator">&ndash;</span>
          <input v-model.number="costMax" type="number" step="0.01" min="0" class="session-filters__input session-filters__input--small" placeholder="Max" @change="emitFilters" />
        </div>
      </div>
      <button class="session-filters__clear" @click="clearFilters">Clear</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const emit = defineEmits<{
  'update:filters': [filters: Record<string, unknown>];
}>();

const search = ref('');
const dateFrom = ref('');
const dateTo = ref('');
const model = ref('');
const project = ref('');
const costMin = ref<number | undefined>(undefined);
const costMax = ref<number | undefined>(undefined);

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function emitFilters() {
  emit('update:filters', {
    search: search.value || undefined,
    dateFrom: dateFrom.value || undefined,
    dateTo: dateTo.value || undefined,
    model: model.value || undefined,
    project: project.value || undefined,
    costMin: costMin.value ?? undefined,
    costMax: costMax.value ?? undefined,
  });
}

function debouncedEmit() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(emitFilters, 300);
}

function clearFilters() {
  search.value = '';
  dateFrom.value = '';
  dateTo.value = '';
  model.value = '';
  project.value = '';
  costMin.value = undefined;
  costMax.value = undefined;
  emitFilters();
}
</script>

<style lang="scss" scoped>
.session-filters {
  @include card;
  padding: $space-3;

  &__row {
    display: flex;
    flex-wrap: wrap;
    gap: $space-3;
    align-items: flex-end;
  }

  &__field {
    display: flex;
    flex-direction: column;
    gap: $space-1;
    flex: 1;
    min-width: 140px;

    &--cost {
      min-width: 200px;
    }
  }

  &__label {
    font-size: $font-xs;
    font-weight: $font-weight-medium;
    color: var(--color-text-tertiary);
  }

  &__input {
    padding: $space-1 $space-2;
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    color: var(--color-text-primary);
    font-size: $font-sm;
    @include transition(border-color);

    &:focus {
      outline: none;
      border-color: var(--color-accent-blue);
    }

    &--small {
      width: 80px;
      flex: 0 0 auto;
    }
  }

  &__range {
    display: flex;
    align-items: center;
    gap: $space-1;
  }

  &__separator {
    color: var(--color-text-tertiary);
  }

  &__clear {
    padding: $space-1 $space-3;
    background: transparent;
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    color: var(--color-text-secondary);
    font-size: $font-sm;
    cursor: pointer;
    @include transition(background, border-color);
    white-space: nowrap;

    &:hover {
      background: var(--color-bg-hover);
      border-color: var(--color-border-secondary);
    }
  }

  @include mobile {
    &__row {
      flex-direction: column;
    }

    &__field {
      min-width: 100%;
    }
  }
}
</style>
