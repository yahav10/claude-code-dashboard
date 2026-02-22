<template>
  <div class="agent-setup">
    <h2 class="agent-setup__title">Start Agent Session</h2>

    <div class="agent-setup__form">
      <label class="agent-setup__label">
        <span class="agent-setup__label-text">Project Path</span>
        <input
          v-model="projectPath"
          class="agent-setup__input"
          placeholder="~/my-project"
          type="text"
        />
      </label>

      <label class="agent-setup__label">
        <span class="agent-setup__label-text">Model</span>
        <select v-model="model" class="agent-setup__input">
          <option v-for="m in availableModels" :key="m.value" :value="m.value">
            {{ m.displayName }}
          </option>
        </select>
      </label>

      <div class="agent-setup__label">
        <span class="agent-setup__label-text">Permission Mode</span>
        <div class="agent-setup__mode-cards">
          <button
            type="button"
            class="agent-setup__mode-card"
            :class="{ 'agent-setup__mode-card--active': permissionMode === 'default' }"
            @click="permissionMode = 'default'"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <rect x="3" y="8" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.5"/>
              <path d="M6 8V5a4 4 0 018 0v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <span>Restricted</span>
          </button>
          <button
            type="button"
            class="agent-setup__mode-card"
            :class="{ 'agent-setup__mode-card--active': permissionMode === 'acceptEdits' }"
            @click="permissionMode = 'acceptEdits'"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M15 7l-8.5 8.5L3 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="14" cy="6" r="4" stroke="currentColor" stroke-width="1.5"/>
            </svg>
            <span>Manual</span>
          </button>
          <button
            type="button"
            class="agent-setup__mode-card"
            :class="{ 'agent-setup__mode-card--active': permissionMode === 'plan' }"
            @click="permissionMode = 'plan'"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 2v4M10 14v4M2 10h4M14 10h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              <circle cx="10" cy="10" r="3" stroke="currentColor" stroke-width="1.5"/>
            </svg>
            <span>Auto</span>
          </button>
        </div>
      </div>

      <label class="agent-setup__label">
        <span class="agent-setup__label-text">System Prompt</span>
        <textarea
          v-model="prompt"
          class="agent-setup__textarea"
          placeholder="What would you like Claude to do?"
          rows="3"
        ></textarea>
      </label>

      <button
        type="button"
        class="agent-setup__start-btn"
        :disabled="!canStart"
        @click="handleStart"
      >
        &#9654; START SESSION
      </button>

      <div v-if="showResume" class="agent-setup__resume">
        <input
          v-model="resumeId"
          class="agent-setup__input"
          placeholder="Session ID to resume..."
          type="text"
        />
        <button
          class="agent-setup__btn agent-setup__btn--primary"
          :disabled="!resumeId.trim()"
          @click="$emit('resume', resumeId.trim())"
        >
          Resume
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

const props = defineProps<{
  availableModels: Array<{ value: string; displayName: string }>;
}>();

const emit = defineEmits<{
  start: [config: { projectPath: string; model: string; permissionMode: 'default' | 'acceptEdits' | 'plan'; prompt: string }];
  resume: [sessionId: string, prompt?: string];
}>();

const projectPath = ref('');
const model = ref(props.availableModels[0]?.value ?? 'claude-sonnet-4-5-20250929');
const permissionMode = ref<'default' | 'acceptEdits' | 'plan'>('default');
const prompt = ref('');
const showResume = ref(false);
const resumeId = ref('');

const canStart = computed(() => projectPath.value.trim() && prompt.value.trim());

function handleStart() {
  if (!canStart.value) return;
  emit('start', {
    projectPath: projectPath.value.trim(),
    model: model.value,
    permissionMode: permissionMode.value,
    prompt: prompt.value.trim(),
  });
}
</script>

<style lang="scss" scoped>
.agent-setup {
  @include card;
  padding: $space-6;
  align-self: start;

  &__title {
    font-size: $font-lg;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    margin-bottom: $space-4;
  }

  &__form {
    display: flex;
    flex-direction: column;
    gap: $space-4;
  }

  &__label {
    display: flex;
    flex-direction: column;
    gap: $space-1;
  }

  &__label-text {
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    color: var(--color-text-secondary);
  }

  &__input {
    padding: $space-2 $space-3;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    color: var(--color-text-primary);
    font-size: $font-sm;
    @include transition(border-color);

    &:focus {
      outline: none;
      border-color: var(--color-accent-blue);
    }
  }

  &__textarea {
    padding: $space-2 $space-3;
    background: var(--color-bg-tertiary);
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-md;
    color: var(--color-text-primary);
    font-size: $font-sm;
    resize: vertical;
    font-family: inherit;
    @include transition(border-color);

    &:focus {
      outline: none;
      border-color: var(--color-accent-blue);
    }
  }

  &__mode-cards {
    display: flex;
    gap: $space-2;
  }

  &__mode-card {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: $space-2;
    padding: $space-3;
    border: 1px solid var(--color-border-primary);
    border-radius: $radius-lg;
    background: transparent;
    color: var(--color-text-secondary);
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    cursor: pointer;
    @include transition(background, border-color, color);
    @include focus-ring;

    &:hover {
      background: var(--color-bg-hover);
      color: var(--color-text-primary);
    }

    &--active {
      border-color: var(--color-accent-purple);
      background: rgba(167, 139, 250, 0.1);
      color: var(--color-accent-purple);
    }
  }

  &__start-btn {
    width: 100%;
    padding: $space-3;
    min-height: 48px;
    border-radius: $radius-lg;
    background: var(--color-accent-purple);
    color: #000;
    font-size: $font-md;
    font-weight: $font-weight-bold;
    letter-spacing: 0.03em;
    margin-top: $space-2;
    @include transition(opacity);
    @include focus-ring;

    &:hover:not(:disabled) { opacity: 0.9; }
    &:disabled { opacity: 0.4; cursor: not-allowed; }
  }

  &__btn {
    padding: $space-2 $space-5;
    border: none;
    border-radius: $radius-md;
    font-size: $font-sm;
    font-weight: $font-weight-medium;
    cursor: pointer;
    @include transition(background, opacity);

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    &--primary {
      background: var(--color-accent-blue);
      color: var(--color-text-inverse);

      &:hover:not(:disabled) {
        opacity: 0.9;
      }
    }

    &--secondary {
      background: transparent;
      color: var(--color-text-secondary);
      border: 1px solid var(--color-border-primary);

      &:hover {
        background: var(--color-bg-hover);
      }
    }
  }

  &__resume {
    display: flex;
    gap: $space-2;
    align-items: center;
  }
}
</style>
