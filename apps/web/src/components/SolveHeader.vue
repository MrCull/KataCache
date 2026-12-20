<script setup lang="ts">
import { computed } from 'vue'
import type { CaseVerdict, ChallengeMeta, Language } from '@practice/judge'
import type { IndexEntry } from '../content/catalogue.ts'
import type { PathProgress } from '../content/paths.ts'
import { shownTopics, topicLabel } from '../content/topics.ts'
import { catalogueLink } from '../shell/catalogueLink.ts'
import { bestLabel, bestTitle, type BestRun } from '../workspace/yourWork.ts'
import ChallengeIcon from './ChallengeIcon.vue'
import LanguagePicker from './LanguagePicker.vue'
import LevelMeter from './LevelMeter.vue'
import { DIFFICULTY_LABELS } from '../content/levels.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import ReportProblem from './ReportProblem.vue'

/** The workspace's title row: back link, title, difficulty, topics, best score, guided path step, Report a problem and C#'s rules. */
const props = defineProps<{
  entry: IndexEntry
  meta: ChallengeMeta
  language: Language
  best: number | null
  bestRun: BestRun | null
  /** The guided path this challenge is a step of, in this language. */
  path: PathProgress | null
  /** How many challenges at this difficulty are solved in this language, out of how many. */
  level: { solved: number; total: number } | null
  /** Another unsolved challenge at this level, to try first: this one comes back before the level ends. */
  skip: IndexEntry | null
  /** When the challenge doesn't offer the language: the languages it does offer, to pick from here. */
  picker: Language[] | null
  failing: CaseVerdict | null
  source: string
}>()
const emit = defineEmits<{ 'switch-language': [language: Language]; skip: [] }>()

const banned = computed(() => props.meta.bannedNamespaces ?? [])
const levelLabel = computed(() => !props.level ? '' : `${props.level.solved} of ${props.level.total} ${DIFFICULTY_LABELS[props.entry.difficulty]} challenges solved in ${LANGUAGE_NAMES[props.language]}`)
const pathStep = computed(() => (props.path ? props.path.steps.findIndex((s) => s.entry.id === props.meta.id) + 1 : 0))
</script>

<template>
  <header class="solve-header">
    <RouterLink :to="catalogueLink" class="back" aria-label="Back to challenges">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
    </RouterLink>
    <ChallengeIcon :icon="entry.icon" :topic="entry.topics[0]" class="ws-icon" />
    <div class="ws-title">
      <h1>{{ meta.title }}</h1>
      <span class="meta">
        <span class="difficulty" :data-level="entry.difficulty">{{ meta.difficulty.replace('-', ' ') }}</span>
        <RouterLink v-if="level" :to="`/?difficulty=${entry.difficulty}`" class="level-link" data-testid="level-progress">
          <LevelMeter :solved="level.solved" :total="level.total" :label="levelLabel" />
        </RouterLink>
        <RouterLink
          v-if="skip"
          :to="`/solve/${skip.id}/${language}`"
          class="skip"
          :title="`Try ${skip.title} first. This one comes back before the level ends.`"
          data-testid="skip-challenge"
          @click="emit('skip')"
        >Skip for now</RouterLink>
        <span v-for="topic in shownTopics(entry.topics, language).slice(0, 2)" :key="topic" class="topic">
          {{ topicLabel(topic) }}
        </span>
        <span v-if="best !== null" class="best" :class="{ partial: best < 100 }" :title="bestTitle(best, bestRun)" data-testid="best-score">{{ bestLabel(best, bestRun) }}</span>
        <RouterLink v-if="path" to="/" class="path" data-testid="path-step">
          {{ path.path.title }}: step {{ pathStep }} of {{ path.steps.length }}
        </RouterLink>
      </span>
    </div>
    <LanguagePicker
      v-if="picker"
      :model-value="language"
      :languages="picker"
      label="Language"
      @update:model-value="(l: Language) => emit('switch-language', l)"
    />
    <ReportProblem :meta="meta" :language="language" :failing="failing" :source="source" />
    <p v-if="language === 'csharp' && banned.length" class="rules" data-testid="rules">
      <strong>Rules:</strong> you can't use
      <template v-for="(ns, i) in banned" :key="ns"><template v-if="i">, </template><code>{{ ns }}</code></template>
      in this challenge.
    </p>
  </header>
</template>

<style scoped>
.solve-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1rem;
  padding-block: 1.15rem;
}
.back {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
}
.back:hover {
  border-color: var(--accent);
  color: var(--accent);
}
.back svg {
  width: 1.1rem;
  height: 1.1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.solve-header h1 {
  margin: 0;
  font-size: clamp(1.45rem, 1.7vw, 1.95rem);
  line-height: 1.18;
  letter-spacing: -0.037em;
  font-weight: 680;
}
.meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 0.42rem;
  color: var(--muted);
  font-size: 0.85rem;
}
.difficulty, .topic::first-letter {
  text-transform: capitalize;
}
.difficulty, .best {
  color: var(--accent);
  font-weight: 600;
}
.difficulty {
  background: var(--accent-soft);
  padding: 0.02rem 0.55rem;
  border-radius: 6px;
}
.difficulty[data-level='medium'] {
  background: #e39c2830;
  color: color-mix(in srgb, #d78300, var(--text) 42%);
}
.difficulty[data-level='hard'] {
  background: #e4526820;
  color: var(--bad);
}
.difficulty[data-level='boss'] {
  background: #9b4fd122;
  color: color-mix(in srgb, #9b4fd1, var(--text) 25%);
}
.level-link {
  display: inline-flex;
  text-decoration: none;
  padding: 0.1rem 0.2rem;
  border-radius: 6px;
}
.level-link:hover {
  background: var(--surface-2);
}
.skip {
  color: var(--muted);
  text-decoration: underline dotted;
  text-underline-offset: 3px;
}
.skip:hover {
  color: var(--accent);
}
.topic + .topic {
  border-left: 1px solid var(--border-strong);
  padding-left: 0.6rem;
}
.rules {
  flex-basis: 100%;
  margin: 0;
  padding: 0.4rem 0.75rem;
  border-left: 3px solid var(--accent-bright);
  background: var(--surface);
}
.best.partial { color: var(--partial); }
@media (min-width: 901px) and (max-height: 820px) {
  .solve-header {
    padding-block: 0.65rem;
  }
}
@media (max-width: 900px) {
  .solve-header {
    gap: 0.7rem;
    padding: 1rem 0;
  }
  .ws-title {
    flex: 1;
  }
  .ws-icon {
    display: none;
  }
  .solve-header h1 {
    font-size: 1.25rem;
  }
  .meta {
    font-size: 0.77rem;
    gap: 0.35rem;
  }
}
</style>
