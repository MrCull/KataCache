<script setup lang="ts">
import { computed, h } from 'vue'
import type { IndexEntry } from '@practice/content'

/** A challenge's icon on a tile coloured by its main topic. */
const props = defineProps<{ icon: IndexEntry['icon']; topic?: string | undefined }>()

// The icon comes from our own content build, but draw only plain SVG shapes anyway.
const SHAPES = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse'])
const ATTRS = /^(d|cx|cy|r|rx|ry|x|y|x1|x2|y1|y2|width|height|points)$/

const shapes = computed(() =>
  props.icon.node
    .filter(([tag]) => SHAPES.has(tag))
    .map(([tag, attrs]) => h(tag, Object.fromEntries(Object.entries(attrs).filter(([k]) => ATTRS.test(k))))),
)
const Shapes = () => shapes.value
</script>

<template>
  <span class="challenge-icon" :style="{ '--h': icon.hue }" :title="topic" aria-hidden="true">
    <svg viewBox="0 0 24 24"><Shapes /></svg>
  </span>
</template>

<style scoped>
.challenge-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 2.8rem;
  height: 2.8rem;
  border-radius: 12px;
  color: hsl(var(--h) 74% 36%);
  background: hsl(var(--h) 84% 94%);
}
:where([data-theme='dark']) .challenge-icon {
  color: hsl(var(--h) 82% 73%);
  background: hsl(var(--h) 70% 55% / 0.16);
}
svg {
  width: 55%;
  height: 55%;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
