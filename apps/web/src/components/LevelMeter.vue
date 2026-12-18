<script setup lang="ts">
import { computed } from 'vue'

/** A small bar and "solved/total" for one difficulty level; `label` is what screen readers and the tooltip say. */
const props = defineProps<{ solved: number; total: number; label: string }>()
const done = computed(() => props.total > 0 && props.solved >= props.total)
</script>

<template>
  <span class="level-meter" :class="{ done }" :title="label">
    <span class="bar" aria-hidden="true"><span class="fill" :style="{ width: `${(100 * solved) / Math.max(total, 1)}%` }" /></span>
    <span aria-hidden="true" class="count">
      <svg v-if="done" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>{{ solved }}/{{ total }} solved
    </span>
    <span class="visually-hidden">{{ label }}</span>
  </span>
</template>

<style scoped>
.level-meter {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--muted);
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: normal;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.bar {
  width: 3.2rem;
  height: 0.32rem;
  border-radius: 99px;
  background: color-mix(in srgb, var(--border-strong) 75%, transparent);
  overflow: hidden;
}
.fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--accent-bright);
}
.count {
  display: inline-flex;
  align-items: center;
  gap: 0.15rem;
}
.done .count {
  color: var(--ok);
}
.count svg {
  width: 0.85rem;
  height: 0.85rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
