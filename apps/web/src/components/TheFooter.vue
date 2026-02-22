<template>
  <footer class="app-footer">
    <span class="app-footer__copyright">
      &copy; {{ year }} Claude Code Dashboard v{{ version }}
    </span>
    <span class="app-footer__status">
      <span class="app-footer__status-dot"></span>
      All Green
    </span>
  </footer>
</template>

<script setup lang="ts">
const year = new Date().getFullYear();
const version = '0.1.0';
</script>

<style lang="scss" scoped>
.app-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: $space-2 $space-4;
  border-top: 1px solid var(--color-border-primary);
  flex-shrink: 0;
  font-size: $font-xs;
  color: var(--color-text-tertiary);

  &__status {
    display: inline-flex;
    align-items: center;
    gap: $space-1;
  }

  &__status-dot {
    width: 6px;
    height: 6px;
    border-radius: $radius-full;
    background: var(--color-success);
  }
}
</style>
