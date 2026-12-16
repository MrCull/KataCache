<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { dayStreak, refreshStreak } from './streak.ts'

// A new day can end a streak while the tab sits open: check again on return.
const onVisible = () => {
  if (document.visibilityState === 'visible') void refreshStreak()
}
onMounted(() => {
  void refreshStreak()
  document.addEventListener('visibilitychange', onVisible)
})
onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisible))
</script>

<template>
  <span
    class="streak"
    :class="{ live: dayStreak > 0 }"
    role="img"
    :aria-label="`Day streak: ${dayStreak} ${dayStreak === 1 ? 'day' : 'days'}`"
    :title="dayStreak ? `${dayStreak}-day streak. Pass a challenge each day to keep it going.` : 'Pass a challenge today to start a streak.'"
    data-testid="day-streak"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3c.5 3-2.5 4.5-2.5 8a2.5 2.5 0 0 0 5 0c0-1-.5-2-1-2.5 2 .5 4.5 3 4.5 6.5A6 6 0 0 1 6 15c0-5 6-7 6-12Z" />
    </svg>
    <span aria-hidden="true">{{ dayStreak }}<span class="days"> day{{ dayStreak === 1 ? '' : 's' }}</span></span>
  </span>
</template>

<style scoped>
.streak {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--muted);
  font-weight: 560;
  font-size: 0.92rem;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
svg {
  width: 1.4rem;
  height: 1.4rem;
  fill: #f78d3e;
}
.live {
  color: var(--text);
}
@media (max-width: 44rem) {
  .days {
    display: none;
  }
}
</style>
