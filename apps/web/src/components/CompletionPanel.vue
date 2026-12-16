<script setup lang="ts">
import type { Language } from '@practice/judge'
import type { Completion } from '../storage/db.ts'
import type { IndexEntry } from '../content/catalogue.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import { formatDuration } from '../workspace/activity.ts'
import HelpTags from './HelpTags.vue'
import { catalogueLink } from '../shell/catalogueLink.ts'

defineProps<{
  completion: Completion
  languageName: string
  language: string
  next: IndexEntry | null
  /** The guided path this challenge is a step of: Continue goes to its next unsolved step instead of the catalogue's next. */
  path?: { title: string; next: IndexEntry | null } | null
  challengeId: string
  /** The challenge's other languages, offered as "Try it in …". */
  otherLanguages: readonly Language[]
}>()
defineEmits<{ compare: [] }>()
</script>

<template>
  <section class="completion" aria-labelledby="completion-heading" data-testid="completion">
    <h3 id="completion-heading">
      {{ completion.repeat ? 'Solved again' : completion.firstPass ? 'Solved!' : 'Solved' }}
      <span v-if="completion.personalBest && !completion.firstPass" class="pb" data-testid="personal-best">New personal best</span>
      <HelpTags :hint-used="completion.hintUsed" :solution-revealed="completion.solutionRevealed" />
    </h3>
    <dl class="stats">
      <div>
        <dt>Time</dt>
        <dd data-testid="solve-time">{{ formatDuration(completion.activeMs) }}</dd>
      </div>
      <div>
        <dt>Runs</dt>
        <dd data-testid="solve-runs">{{ completion.runs }}</dd>
      </div>
      <div>
        <dt>Language</dt>
        <dd>{{ languageName }}</dd>
      </div>
      <div v-if="!completion.firstPass">
        <dt>Your fastest</dt>
        <dd data-testid="solve-fastest">{{ formatDuration(completion.fastestMs) }}</dd>
      </div>
    </dl>
    <p class="muted">
      {{ completion.repeat ? 'These are your stats from when you first solved it. Reset the code to time a fresh solve.' : 'Time counts editing and running, not pauses over 5 minutes.' }}
    </p>
    <p class="actions">
      <RouterLink v-if="path?.next" :to="`/solve/${path.next.id}/${language}`" class="button primary" data-testid="next-challenge">
        Continue {{ path.title }}: {{ path.next.title }} →
      </RouterLink>
      <template v-else-if="path">
        <span data-testid="path-finished">You've finished every step of {{ path.title }}.</span>
        <RouterLink :to="catalogueLink" class="button" data-testid="next-challenge">Back to challenges</RouterLink>
      </template>
      <RouterLink v-else-if="next" :to="`/solve/${next.id}/${language}`" class="button primary" data-testid="next-challenge">
        Next challenge: {{ next.title }} →
      </RouterLink>
      <template v-else>
        <span>That was the last challenge in {{ languageName }}.</span>
        <RouterLink :to="catalogueLink" class="button" data-testid="next-challenge">Back to challenges</RouterLink>
      </template>
      <RouterLink v-for="l in otherLanguages" :key="l" :to="`/solve/${challengeId}/${l}`" class="button" :data-testid="`try-${l}`">
        Try it in {{ LANGUAGE_NAMES[l] }}
      </RouterLink>
      <button type="button" class="button" data-testid="compare-reference" @click="$emit('compare')">Compare with the reference</button>
    </p>
  </section>
</template>

<style scoped>
.completion {
  border: 1px solid color-mix(in srgb, var(--ok) 35%, var(--border));
  background: color-mix(in srgb, var(--ok) 6%, var(--surface));
  border-radius: var(--radius-lg);
  padding: 0.9rem 1.1rem;
  margin: 0.5rem 0;
}
h3 {
  font-size: 1.05rem;
  margin: 0 0 0.5rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: baseline;
}
.pb {
  font-size: 0.85rem;
  border: 1px solid var(--accent);
  border-radius: 999px;
  padding: 0 0.5rem;
}
.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  margin: 0;
}
dt {
  color: var(--muted);
  font-size: 0.85rem;
}
dd {
  margin: 0;
  font-weight: 600;
}
.muted {
  color: var(--muted);
  font-size: 0.85rem;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  margin-bottom: 0;
}
.button {
  display: inline-block;
  font: inherit;
  font-size: 0.92rem;
  font-weight: 500;
  color: var(--text);
  background: var(--surface);
  cursor: pointer;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius);
  padding: 0.4rem 0.9rem;
  text-decoration: none;
}
.primary {
  background: var(--accent);
  color: var(--bg);
  border-color: var(--accent);
  font-weight: 600;
}
</style>
