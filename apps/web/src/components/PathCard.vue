<script setup lang="ts">
import { computed } from 'vue'
import type { PathProgress } from '../content/paths.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import { track } from '../analytics.ts'

/** `compact`: one line, for learners browsing another language (docs/decisions/2026-12-16-feedback-pass.md). */
const props = defineProps<{ progress: PathProgress; compact?: boolean }>()

const total = computed(() => props.progress.steps.length)
const link = (id: string) => `/solve/${id}/${props.progress.path.language}`
/** Start, Continue or Review: always straight to a challenge, never to a list. */
const action = computed(() => {
  const { next, solved, steps } = props.progress
  if (!next) return { label: 'Review the final challenge', to: link(steps.at(-1)!.entry.id), kind: 'review' }
  return { label: `${solved === 0 ? 'Start' : 'Continue'}: ${next.entry.title}`, to: link(next.entry.id), kind: solved === 0 ? 'start' : 'continue' }
})
</script>

<template>
  <section class="path-card" :class="{ compact }" :aria-labelledby="`path-${progress.path.id}`" :data-testid="`path-${progress.path.id}`">
    <div class="intro">
      <p class="eyebrow">Guided path <span class="lang">{{ LANGUAGE_NAMES[progress.path.language] }}</span></p>
      <h2 :id="`path-${progress.path.id}`">{{ progress.path.title }}</h2>
      <p v-if="!compact" class="summary">{{ progress.path.summary }}</p>
      <p class="actions">
        <RouterLink
          :to="action.to"
          class="button primary"
          data-testid="path-continue"
          @click="track('path_continue', { path_id: progress.path.id, kind: action.kind, solved: progress.solved })"
        >
          {{ action.label }} →
        </RouterLink>
        <span class="count" data-testid="path-count">{{ progress.solved }} of {{ total }} solved</span>
      </p>
    </div>
    <ol v-if="!compact" class="steps">
      <li v-for="(step, i) in progress.steps" :key="step.entry.id" :data-solved="step.solved" :data-next="step === progress.next" :data-testid="`path-step-${step.entry.id}`">
        <RouterLink :to="link(step.entry.id)" class="step">
          <span class="num" aria-hidden="true">
            <svg v-if="step.solved" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
            <template v-else>{{ i + 1 }}</template>
          </span>
          <span class="txt">
            <span class="skill">{{ step.skill }}</span>
            <span class="title">{{ step.entry.title }}<span class="visually-hidden">{{ step.solved ? ', solved' : '' }}</span></span>
          </span>
        </RouterLink>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.path-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  gap: 1.25rem 2rem;
  margin-top: 1rem;
  padding: 1.4rem 1.5rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border);
  background:
    radial-gradient(520px circle at 100% 0, var(--accent-soft), transparent 65%),
    var(--surface);
  box-shadow: var(--shadow);
}
.compact {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  padding: 0.6rem 0.9rem;
  box-shadow: none;
}
.compact .intro {
  display: contents;
}
.compact h2 {
  margin: 0;
  font-size: 1rem;
  letter-spacing: -0.01em;
}
.compact .actions {
  margin-left: auto;
}
.compact .button {
  padding: 0.3rem 0.8rem;
  font-size: 0.88rem;
  background: none;
  color: var(--accent);
  box-shadow: inset 0 0 0 1px var(--accent);
}
.eyebrow {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--accent);
}
.lang {
  padding: 0.05rem 0.5rem;
  border-radius: 999px;
  background: var(--accent-soft);
  letter-spacing: 0;
  text-transform: none;
}
h2 {
  margin: 0.35rem 0 0;
  font-size: 1.45rem;
  letter-spacing: -0.03em;
}
.summary {
  margin: 0.4rem 0 1rem;
  color: var(--muted);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin: 0;
}
.button {
  display: inline-block;
  font-size: 0.95rem;
  font-weight: 600;
  border-radius: var(--radius);
  padding: 0.5rem 1rem;
  text-decoration: none;
  background: var(--accent);
  color: var(--bg);
}
.button:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
}
.count {
  color: var(--muted);
  font-size: 0.85rem;
}
.steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.2rem;
  align-self: center;
}
.steps li {
  position: relative;
}
/* The line joining each step to the next. */
.steps li:not(:last-child)::after {
  content: '';
  position: absolute;
  left: calc(0.6rem + 0.8rem - 1px);
  top: calc(0.4rem + 1.6rem);
  height: calc(100% - 1.6rem + 0.2rem);
  width: 2px;
  background: var(--border);
}
.steps li[data-solved='true']:not(:last-child)::after {
  background: var(--ok);
}
.step {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.4rem 0.6rem;
  border-radius: 12px;
  color: var(--text);
  text-decoration: none;
}
.step:hover {
  background: var(--surface-2);
}
.step:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 1px;
}
.num {
  display: grid;
  place-items: center;
  flex: none;
  width: 1.6rem;
  height: 1.6rem;
  border-radius: 50%;
  border: 2px solid var(--border-strong);
  background: var(--surface);
  font-size: 0.78rem;
  font-weight: 650;
  color: var(--muted);
}
[data-next='true'] .num {
  border-color: var(--accent);
  color: var(--accent);
  box-shadow: 0 0 0 4px var(--accent-soft);
}
[data-solved='true'] .num {
  border-color: var(--ok);
  background: var(--ok);
  color: var(--bg);
}
.num svg {
  width: 0.9rem;
  height: 0.9rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.txt {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.skill {
  font-weight: 600;
  letter-spacing: -0.01em;
}
.title {
  font-size: 0.82rem;
  color: var(--muted);
}

@media (max-width: 48rem) {
  .path-card {
    grid-template-columns: minmax(0, 1fr);
    padding: 1.1rem;
  }
}
</style>
