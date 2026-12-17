<script setup lang="ts">
import { computed } from 'vue'
import { DIFFICULTIES, type Difficulty, type Language } from '@practice/judge'
import type { IndexEntry, TopicMatch } from '../content/catalogue.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import { catalogueLink } from '../shell/catalogueLink.ts'

/** What to do after solving: the next challenge (or the path's next step), other languages, and the reference. */
const props = defineProps<{
  alternative?: IndexEntry | null
  primaryOnly?: boolean
  languageName: string
  language: string
  next: IndexEntry | null
  related?: TopicMatch | null | undefined
  /** The guided path this challenge is a step of: Continue goes to its next unsolved step instead of the catalogue's next. */
  path?: { title: string; next: IndexEntry | null } | null | undefined
  challengeId: string
  /** The challenge's other languages, offered as "Try it in …". */
  otherLanguages: readonly Language[]
}>()
defineEmits<{ compare: [] }>()

function level(difficulty: Difficulty) {
  return difficulty[0]!.toUpperCase() + difficulty.slice(1)
}

// A second suggestion can wrap back to easier work when a level is complete.
const alternativeLabel = computed(() => {
  if (!props.next || !props.alternative) return ''
  const from = DIFFICULTIES.indexOf(props.next.difficulty)
  const to = DIFFICULTIES.indexOf(props.alternative.difficulty)
  const target = level(props.alternative.difficulty)
  if (to === from + 2) return `Skip ${level(DIFFICULTIES[from + 1]!)} → ${target}`
  if (to > from) return `Skip ahead to ${target}`
  return `Another option · ${target}`
})
</script>

<template>
  <div class="actions">
    <RouterLink v-if="path?.next" :to="`/solve/${path.next.id}/${language}`" class="button primary" :data-testid="primaryOnly ? undefined : 'next-challenge'">
      Continue {{ path.title }}: {{ path.next.title }} →
    </RouterLink>
    <template v-else-if="path">
      <span data-testid="path-finished">You've finished every step of {{ path.title }}.</span>
      <RouterLink :to="catalogueLink" class="button" :data-testid="primaryOnly ? undefined : 'next-challenge'">Back to challenges</RouterLink>
    </template>
    <RouterLink v-else-if="next" :to="`/solve/${next.id}/${language}`" class="button primary" :data-testid="primaryOnly ? undefined : 'next-challenge'">
      <small>Continue · {{ level(next.difficulty) }}</small>{{ next.title }} <span>→</span>
    </RouterLink>
    <template v-else>
      <span>That was the last challenge in {{ languageName }}.</span>
      <RouterLink :to="catalogueLink" class="button" :data-testid="primaryOnly ? undefined : 'next-challenge'">Back to challenges</RouterLink>
    </template>
    <RouterLink v-if="!path && alternative" :to="`/solve/${alternative.id}/${language}`" class="button">
      <small>{{ alternativeLabel }}</small>{{ alternative.title }} <span>→</span>
    </RouterLink>
  </div>
  <div v-if="!primaryOnly" class="secondary">
    <slot name="review" />
    <button type="button" data-testid="compare-reference" @click="$emit('compare')">Compare solutions</button>
    <RouterLink v-if="next && !path" to="/challenges">All challenges</RouterLink>
    <details v-if="related || otherLanguages.length || $slots.default">
      <summary>More</summary>
      <slot />
      <RouterLink v-if="related && related.entry.id !== alternative?.id" :to="`/solve/${related.entry.id}/${language}`" class="button" data-testid="more-topic">
        More {{ related.topic }} · {{ related.entry.title }}
      </RouterLink>
      <RouterLink v-for="l in otherLanguages" :key="l" :to="`/solve/${challengeId}/${l}`" class="button" :data-testid="`try-${l}`">
        Try it in {{ LANGUAGE_NAMES[l] }}
      </RouterLink>
    </details>
  </div>
</template>

<style scoped>
.actions {
  display: flex;
  gap: .7rem;
  flex-wrap: wrap;
  margin: 1rem 0 .6rem;
}
.button {
  display: block;
  flex: 1 1 12rem;
  font-weight: 650;
  text-align: left;
  padding: .78rem 1rem;
  line-height: 1.32;
  border: 1px solid color-mix(in srgb, var(--accent) 36%, var(--border));
  border-radius: 11px;
  background: var(--surface);
  color: var(--text);
  text-decoration: none;
}
.button:hover { box-shadow: 0 0 0 3px var(--accent-soft); border-color: var(--accent); }
.primary { background: var(--accent); color: var(--surface); }
small { display: block; font-weight: 500; margin-bottom: 3px; }
span { float: right; }
.secondary { display: flex; flex-wrap: wrap; align-items: baseline; gap: .4rem 1rem; font-size: .85rem; }
button, summary, :slotted(button) { color: var(--accent); border: none; background: none; padding: .3rem 0; cursor: pointer; font: inherit; }
button:hover, summary:hover, :slotted(button:hover) { text-decoration: underline; }
details[open] { width: 100%; }
details a { display: inline-block; margin: .25rem .5rem .25rem 0; font-size: .85rem; }
</style>
