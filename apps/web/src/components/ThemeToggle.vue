<script setup lang="ts">
import { computed } from 'vue'
import { setTheme, theme } from '../theme.ts'
import { track } from '../analytics.ts'

const next = computed(() => (theme.value === 'dark' ? 'light' : 'dark'))

function toggle(event: MouseEvent) {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  track('theme_change', { theme: next.value })
  setTheme(next.value, { x: box.left + box.width / 2, y: box.top + box.height / 2 })
}
</script>

<template>
  <button type="button" class="theme-toggle" :aria-label="`Switch to ${next} theme`" :title="`Switch to ${next} theme`" data-testid="theme-toggle" @click="toggle">
    <!-- Moon in light mode, sun in dark mode: the button shows where it takes you. -->
    <svg v-if="theme === 'light'" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
    </svg>
    <svg v-else viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  </button>
</template>

<style scoped>
.theme-toggle {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border-radius: 999px;
}
svg {
  width: 1.1rem;
  height: 1.1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
