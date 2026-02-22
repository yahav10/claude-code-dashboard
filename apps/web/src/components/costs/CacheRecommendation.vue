<template>
  <div v-if="recommendation" class="cache-rec">
    <span class="cache-rec__label">
      RECOMMENDATION
      <InfoTooltip text="Personalized advice based on your cache hit rate and per-model performance. Prompt caching works best when you use consistent system instructions and prompt prefixes." />
    </span>
    <p class="cache-rec__text">"{{ recommendation }}"</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import InfoTooltip from '../InfoTooltip.vue';

const props = defineProps<{
  cacheHitRate: number;
  byModel?: Array<{ model: string; hitRate: number }>;
}>();

const recommendation = computed(() => {
  if (props.cacheHitRate < 0.2) {
    return 'Your overall cache hit rate is very low. Consider prepending frequently used system instructions to take advantage of prompt caching and reduce costs.';
  }
  if (props.cacheHitRate < 0.4) {
    return 'Your cache hit rate could be improved. Try to structure prompts with consistent prefixes so the cache can be reused across sessions.';
  }

  if (props.byModel && props.byModel.length > 0) {
    const worst = [...props.byModel].sort((a, b) => a.hitRate - b.hitRate)[0];
    if (worst && worst.hitRate < 0.3) {
      const name = worst.model.includes('opus') ? 'Opus' : worst.model.includes('haiku') ? 'Haiku' : worst.model.includes('sonnet') ? 'Sonnet' : worst.model;
      return `Your ${name} hit rate is low. Consider prepending frequent system instructions to take advantage of prompt caching.`;
    }
  }

  if (props.cacheHitRate > 0.7) {
    return 'Excellent cache utilization! Your prompts are well-structured for caching, resulting in significant cost savings.';
  }

  return null;
});
</script>

<style lang="scss" scoped>
.cache-rec {
  @include card;
  padding: $space-4;
  text-align: center;

  &__label {
    font-size: $font-xs;
    font-weight: $font-weight-semibold;
    color: var(--color-text-tertiary);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    display: block;
    margin-bottom: $space-2;
  }

  &__text {
    font-size: $font-sm;
    color: var(--color-text-secondary);
    font-style: italic;
    line-height: 1.6;
    max-width: 480px;
    margin: 0 auto;
  }
}
</style>
