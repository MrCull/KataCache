<script setup lang="ts">
import { ref } from 'vue'
import SolvedDialog from './SolvedDialog.vue'
import type { Language } from '@practice/judge'
import type { Completion } from '../storage/db.ts'
import type { IndexEntry, TopicMatch } from '../content/catalogue.ts'
import { formatDuration } from '../workspace/activity.ts'
import HelpTags from './HelpTags.vue'
import NextActions from './NextActions.vue'

defineProps<{
  completion: Completion
  title?: string
  total?: number
  alternative?: IndexEntry | null
  celebrate?: boolean
  milestone?: boolean
  untimed?: boolean
  languageName: string
  language: string
  next: IndexEntry | null
  related?: TopicMatch | null | undefined
  /** The guided path this challenge is a step of: Continue goes to its next unsolved step instead of the catalogue's next. */
  path?: { title: string; next: IndexEntry | null } | null
  challengeId: string
  /** The challenge's other languages, offered as "Try it in …". */
  otherLanguages: readonly Language[]
}>()
defineEmits<{ compare: []; review: [] }>()
const panel = ref<HTMLElement>()
const dismissed = ref(false)
</script>

<template>
  <section ref="panel" tabindex="-1" class="completion" aria-labelledby="completion-heading" data-testid="completion">
    <h3 id="completion-heading">
      {{ completion.repeat ? '✓ Solved again' : '✓ Challenge solved!' }}
      <span v-if="completion.personalBest && !completion.firstPass" class="pb" data-testid="personal-best">New personal best</span>
      <HelpTags :hint-used="completion.hintUsed" :solution-revealed="completion.solutionRevealed" />
    </h3>
    <div v-if="total">All {{ total }} tests passed · {{ languageName }}</div>
    <NextActions
      :language="language"
      :language-name="languageName"
      :next="next"
      :alternative="alternative ?? null"
      :related="related"
      :path="path"
      :challenge-id="challengeId"
      :other-languages="otherLanguages"
      @compare="$emit('compare')"
    >
      <template #review><button @click="$emit('review')">Review tests</button></template>
      <dl v-if="!untimed" class="stats">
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
        <div v-if="!completion.firstPass && completion.fastestMs">
          <dt>Your fastest</dt>
          <dd data-testid="solve-fastest">{{ formatDuration(completion.fastestMs) }}</dd>
        </div>
      </dl>
      <p v-if="!untimed" class="muted">
        {{ completion.repeat ? 'These are your stats from when you first solved it. Reset the code to time a fresh solve.' : 'Time counts editing and running, not pauses over 5 minutes.' }}
      </p>
    </NextActions>
    <SolvedDialog
      v-if="celebrate && !dismissed && completion.firstPass && !completion.repeat"
      :panel="panel" :title="title ?? ''" :total="total ?? 0" :milestone="!!milestone"
      @dismiss="dismissed = true"
    >
      <NextActions
        primary-only :language="language" :language-name="languageName"
        :next="next" :alternative="alternative ?? null" :path="path"
        :challenge-id="challengeId" :other-languages="[]"
      />
    </SolvedDialog>
  </section>
</template>

<style scoped>
.completion {
  border: 1px solid color-mix(in srgb, var(--ok) 35%, var(--border));
  background: color-mix(in srgb, var(--ok) 6%, var(--surface));
  border-radius: var(--radius-lg);
  padding: 0.9rem 1.1rem;
  margin: 0 calc(-1 * var(--panel-pad)) .8rem;
  outline-offset: -3px;
}
h3 {
  font-size: 1.28rem;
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
@media (prefers-reduced-motion: no-preference) {
  .pb { animation: gold 1.3s ease-out; }
  @keyframes gold { 30% { box-shadow: 0 0 18px #e6b146; background: #e6b14640; } }
}
</style>
