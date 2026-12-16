<script setup lang="ts">
import type { Language } from '@practice/judge'
import type { IndexEntry, TopicMatch } from '../content/catalogue.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import { catalogueLink } from '../shell/catalogueLink.ts'

/** What to do after solving: the next challenge (or the path's next step), other languages, and the reference. */
defineProps<{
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
</script>

<template>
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
    <RouterLink v-if="related" :to="`/solve/${related.entry.id}/${language}`" class="button" data-testid="more-topic">
      More {{ related.topic }} · {{ related.entry.title }}
    </RouterLink>
    <RouterLink v-for="l in otherLanguages" :key="l" :to="`/solve/${challengeId}/${l}`" class="button" :data-testid="`try-${l}`">
      Try it in {{ LANGUAGE_NAMES[l] }}
    </RouterLink>
    <button type="button" class="button" data-testid="compare-reference" @click="$emit('compare')">Compare with the reference</button>
  </p>
</template>

<style scoped>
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
