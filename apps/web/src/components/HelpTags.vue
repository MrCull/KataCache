<script setup lang="ts">
/** "Hint used" and "Solution revealed": an honest record, never a penalty. */
defineProps<{ hintUsed?: boolean | undefined; solutionRevealed?: boolean | undefined }>()
</script>

<template>
  <span v-if="hintUsed || solutionRevealed" class="help-tags">
    <span v-if="hintUsed" class="help-tag" data-testid="tag-hint">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2Z" /></svg>Hint used
    </span>
    <span v-if="solutionRevealed" class="help-tag" data-testid="tag-solution">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>Solution revealed
    </span>
  </span>
</template>

<style scoped>
.help-tags {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.help-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  font-weight: 500;
  padding: 0.12rem 0.55rem 0.12rem 0.45rem;
  border-radius: 999px;
  background: color-mix(in srgb, #e0a100 16%, var(--surface));
  color: var(--text);
  white-space: nowrap;
}
svg {
  width: 0.85rem;
  height: 0.85rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
