<template>
  <Teleport to="body">
    <div v-if="request" class="approval-modal" @click.self="emit('deny', request.requestId, 'User dismissed')">
      <div class="approval-modal__card">
        <div class="approval-modal__accent" :class="`approval-modal__accent--${request.riskLevel}`"></div>

        <div class="approval-modal__header">
          <svg class="approval-modal__warn-icon" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12 9v4M12 17h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" stroke-width="2"/>
          </svg>
          <div>
            <h3 class="approval-modal__title">{{ riskTitle }} Permission</h3>
            <p class="approval-modal__subtitle">Security Approval Required</p>
          </div>
        </div>

        <div class="approval-modal__body">
          <div class="approval-modal__actions-box">
            <p class="approval-modal__actions-label">The agent is requesting to:</p>
            <div class="approval-modal__action-item">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M2 3h10v9H2z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
                <path d="M5 1v4M9 1v4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
              </svg>
              <span><strong>{{ request.toolName }}</strong></span>
            </div>
            <pre class="approval-modal__params"><code>{{ formatInput(request.input) }}</code></pre>
          </div>

          <div v-if="request.riskLevel === 'high'" class="approval-modal__warning-box">
            <span>This action may have irreversible side effects. Review carefully before approving.</span>
          </div>
        </div>

        <div class="approval-modal__footer">
          <div class="approval-modal__buttons">
            <button class="approval-modal__btn approval-modal__btn--deny" @click="emit('deny', request.requestId, 'User denied')">
              Deny
            </button>
            <button class="approval-modal__btn approval-modal__btn--allow" @click="emit('approve', request.requestId)">
              Allow Action
            </button>
          </div>
          <div class="approval-modal__compliance">
            <span>CSI SECURITY PROTOCOL</span>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { AgentPermissionRequest } from '../../stores/agent';

const props = defineProps<{
  request: AgentPermissionRequest;
}>();

const emit = defineEmits<{
  approve: [requestId: string];
  deny: [requestId: string, message?: string];
}>();

const riskTitle = computed(() => {
  switch (props.request?.riskLevel) {
    case 'high': return 'High Risk';
    case 'medium': return 'Medium Risk';
    default: return 'Low Risk';
  }
});

function formatInput(input: unknown): string {
  try {
    return JSON.stringify(input, null, 2);
  } catch {
    return String(input);
  }
}
</script>

<style lang="scss" scoped>
.approval-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  padding: $space-4;

  &__card {
    @include glass;
    width: 90%;
    max-width: 560px;
    max-height: 80vh;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    @include custom-scrollbar;
  }

  &__accent {
    height: 4px;
    border-radius: $radius-lg $radius-lg 0 0;

    &--high { background: var(--color-accent-red); }
    &--medium { background: var(--color-accent-orange); }
    &--low { background: var(--color-accent-green); }
  }

  &__header {
    display: flex;
    align-items: flex-start;
    gap: $space-3;
    padding: $space-4 $space-4 0;
  }

  &__warn-icon {
    color: var(--color-accent-orange);
    flex-shrink: 0;
    margin-top: 2px;
  }

  &__title {
    font-size: $font-lg;
    font-weight: $font-weight-bold;
    color: var(--color-text-primary);
    margin: 0;
  }

  &__subtitle {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    margin: $space-1 0 0;
  }

  &__body {
    padding: $space-4;
    display: flex;
    flex-direction: column;
    gap: $space-3;
  }

  &__actions-box {
    background: var(--color-bg-tertiary);
    border-radius: $radius-md;
    padding: $space-3;
  }

  &__actions-label {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    margin: 0 0 $space-2;
  }

  &__action-item {
    display: flex;
    align-items: center;
    gap: $space-2;
    font-size: $font-sm;
    color: var(--color-text-primary);
    padding: $space-1 0;
  }

  &__params {
    margin: $space-2 0 0;
    padding: $space-2;
    background: rgba(0, 0, 0, 0.2);
    border-radius: $radius-sm;
    font-family: 'JetBrains Mono', monospace;
    font-size: $font-xs;
    color: var(--color-text-secondary);
    max-height: 200px;
    overflow-y: auto;
    @include custom-scrollbar;
    white-space: pre-wrap;
    word-break: break-all;
  }

  &__warning-box {
    padding: $space-3;
    background: rgba(248, 113, 113, 0.1);
    border: 1px solid rgba(248, 113, 113, 0.2);
    border-radius: $radius-md;
    font-size: $font-sm;
    color: var(--color-accent-red);
  }

  &__footer {
    padding: 0 $space-4 $space-4;
    display: flex;
    flex-direction: column;
    gap: $space-3;
  }

  &__buttons {
    display: flex;
    gap: $space-3;
    justify-content: flex-end;
  }

  &__btn {
    padding: $space-2 $space-5;
    border-radius: $radius-md;
    font-size: $font-sm;
    font-weight: $font-weight-semibold;
    min-height: 40px;
    @include transition(background, border-color);
    @include focus-ring;

    &--deny {
      background: transparent;
      border: 1px solid var(--color-border-secondary);
      color: var(--color-text-secondary);

      &:hover {
        background: var(--color-bg-hover);
        color: var(--color-text-primary);
      }
    }

    &--allow {
      background: var(--color-accent-purple);
      color: #000;
      border: 1px solid transparent;

      &:hover { opacity: 0.9; }
    }
  }

  &__compliance {
    text-align: center;
    font-size: $font-xs;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
}
</style>
