<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { QueryModelId } from '@practice/judge'
import ResultRows from './ResultRows.vue'

/**
 * A query lab case's result rows (docs/decisions/2026-12-16-ef-results.md).
 * A pass shows one table: the learner's rows, which match. Otherwise Expected
 * and Your result sit side by side when both fit the width without scrolling
 * sideways, and stack when either would scroll.
 */
const props = defineProps<{
  model: QueryModelId
  dto: string
  expected: unknown
  actual: unknown
  passed: boolean
}>()

const root = ref<HTMLElement | null>(null)
const stacked = ref(false)

/** Each table's natural width, read in one synchronous pass with the stretching turned off, so nothing paints in between. */
function measure() {
  const el = root.value
  if (!el || props.passed) return
  el.classList.add('measuring')
  const widths = [...el.querySelectorAll('table')].map((t) => t.getBoundingClientRect().width)
  el.classList.remove('measuring')
  const gap = 16 // matches the 1rem column gap
  const room = el.clientWidth
  // Nothing measured (no layout yet, e.g. in tests): leave the layout as it is.
  if (!room || widths.some((w) => !w)) return
  stacked.value = widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1) > room
}

let observer: ResizeObserver | null = null
onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    observer = new ResizeObserver(() => measure())
    observer.observe(root.value)
  }
})
onBeforeUnmount(() => observer?.disconnect())
watch(() => [props.expected, props.actual], () => void nextTick(measure))
</script>

<template>
  <div v-if="passed && actual !== undefined" class="match">
    <figure>
      <figcaption data-testid="matches-expected"><span class="status-ok">✓</span> Your result matches expected</figcaption>
      <div data-testid="actual"><ResultRows :model="model" :dto="dto" :rows="actual" /></div>
    </figure>
  </div>
  <div v-else ref="root" class="compare" :class="{ stacked }" :data-layout="stacked ? 'stacked' : 'side-by-side'" data-testid="compare">
    <figure>
      <figcaption>Expected</figcaption>
      <div data-testid="expected"><ResultRows :model="model" :dto="dto" :rows="expected" /></div>
    </figure>
    <figure v-if="actual !== undefined">
      <figcaption>Your result</figcaption>
      <div data-testid="actual"><ResultRows :model="model" :dto="dto" :rows="actual" /></div>
    </figure>
  </div>
</template>

<style scoped>
.compare {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 0.6rem 1rem;
}
.compare.stacked {
  grid-template-columns: minmax(0, 1fr);
}
figure {
  margin: 0;
  min-width: 0;
  overflow-x: auto;
}
figcaption {
  color: var(--muted);
  margin-bottom: 0.2rem;
}
/* Measuring: each table at its natural width, not stretched to its column. */
.measuring figure {
  overflow: visible;
}
.measuring :deep(table) {
  min-width: 0;
  width: max-content;
}
.measuring :deep(td:last-child),
.measuring :deep(th:last-child) {
  width: auto;
}
</style>
