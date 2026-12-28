<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { DIFFICULTIES, LANGUAGES, type Difficulty, type Language } from '@practice/judge'
import { loadIndex, search, type IndexEntry } from '../content/catalogue.ts'
import { LANGUAGE_NAMES, LANGUAGE_ORDER, openingLanguage } from '../content/languages.ts'
import { shownTopics, topicLabel } from '../content/topics.ts'
import { bestLabel, bestTitle, yourWork, type BestRun, type WorkItem } from '../workspace/yourWork.ts'
import { allRecords, getSetting, setSetting, type Activity, type Progress } from '../storage/db.ts'
import IntroductionDialog from '../components/IntroductionDialog.vue'
import { introIds, lessons } from '../workspace/introduction.ts'
import HelpTags from '../components/HelpTags.vue'
import { shortcut } from '../shell/platform.ts'
import { rememberCatalogue, savedScroll } from '../shell/catalogueLink.ts'
import ChallengeIcon from '../components/ChallengeIcon.vue'
import LanguagePicker from '../components/LanguagePicker.vue'
import SegmentedControl from '../components/SegmentedControl.vue'
import PathCard from '../components/PathCard.vue'
import { pathProgress, type GuidedPath } from '../content/paths.ts'
import { DIFFICULTY_LABELS, levelProgress } from '../content/levels.ts'

const route = useRoute()
const router = useRouter()

type View = 'list' | 'cards'
const VIEWS = [
  { value: 'list', label: 'List view', icon: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01' },
  { value: 'cards', label: 'Card view', icon: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z' },
] as const
/** How many of the four bars light up; Tutorial and Boss show a glyph instead. */
const LEVEL_BARS: Partial<Record<Difficulty, number>> = { basics: 1, easy: 2, medium: 3, hard: 4 }
const DIFFICULTY_OPTIONS = [{ value: '', label: 'All' }, ...DIFFICULTIES.map((d) => ({ value: d, label: DIFFICULTY_LABELS[d] }))]

const entries = shallowRef<IndexEntry[]>([])
const paths = shallowRef<GuidedPath[]>([])
const progress = shallowRef<Progress[]>([])
const activity = shallowRef<Activity[]>([])
const work = shallowRef(new Map<string, WorkItem>())
const progressFilter = computed(() => {
  const key = route.query.status
  return key === 'unsolved' || key === 'in-progress' || key === 'solved' ? key : ''
})
const error = ref<string | null>(null)
const loading = ref(true)
/** JavaScript first (docs/decisions/2026-12-14-javascript-default.md); the last language a learner chose wins after that. */
const practising = ref<Language>('javascript')
const view = ref<View>('list')
/** Prompt for a language until a choice is saved. */
const introduction = ref(false)
async function dismiss() {
  // Finish saving before returning to the catalogue, even on an immediate reload.
  await setSetting('introSeen', true).catch(() => undefined)
  introduction.value = false
}
const firstVisit = ref(true)
/** The tutorial challenge, opened from the catalogue: run the same A/B choice and guided run as the welcome. */
const tutorial = ref<{ language: Language, replay: boolean }>()
function openTutorial(event: MouseEvent, e: IndexEntry) {
  const language = linkLanguage(e)
  if (lessons[language].id !== e.id || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  // Practice only when they already have work here, so the lesson's code never replaces their draft or best.
  tutorial.value = { language, replay: work.value.has(`${e.id}/${language}`) }
}
const groupsEl = ref<HTMLElement>()

// Search and difficulty live in the URL so Back and shared links restore them.
const q = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''))
const difficulty = computed(() => (typeof route.query.difficulty === 'string' ? route.query.difficulty : ''))
/** The catalogue lists the language being practised; challenges in other languages only on request. */
const allLanguages = computed(() => route.query.all === '1')

function setQuery(key: string, value: string) {
  void router.replace({ query: { ...route.query, [key]: value || undefined } })
}

// Back to challenges returns here, with the same search, filters and scroll.
const onCatalogue = () => route.path === '/'
watch(
  () => route.fullPath,
  (path) => {
    if (onCatalogue()) rememberCatalogue(path)
  },
  { immediate: true },
)
/** Ignores the scroll to the top when leaving, and while the list is still loading. */
function onScroll() {
  if (onCatalogue() && !loading.value) rememberCatalogue(route.fullPath, scrollY)
}
addEventListener('scroll', onScroll, { passive: true })
onBeforeUnmount(() => removeEventListener('scroll', onScroll))

/** The challenges on offer: in the language being practised, unless every language is asked for. */
const listed = computed(() => (allLanguages.value ? entries.value : eligible.value))
const results = computed(() => search(listed.value, q.value).filter((e) => {
  if (difficulty.value && e.difficulty !== difficulty.value) return false
  switch (progressFilter.value) {
    case 'in-progress': return status(e).kind === 'tried'
    case 'unsolved': return status(e).kind !== 'solved'
    case 'solved': return status(e).kind === 'solved'
    default: return true
  }
}))
/**
 * A finished level starts folded, so the list opens on what's left to do. Only on the plain list:
 * a search, a filter or every language is asked for on purpose, so it shows every match.
 */
const foldable = computed(() => !q.value && !difficulty.value && !progressFilter.value && !allLanguages.value)
/** The finished levels opened on this visit. */
const opened = ref(new Set<Difficulty>())
function toggleLevel(d: Difficulty) {
  const next = new Set(opened.value)
  if (!next.delete(d)) next.add(d)
  opened.value = next
}
/**
 * In difficulty order, then by title, as the content build sorts them. Each level's progress
 * counts every challenge at that level in the language being practised, whatever the filters show.
 */
const groups = computed(() =>
  DIFFICULTIES.map((d) => {
    const level = levelProgress(entries.value, progress.value, practising.value, d)
    const done = foldable.value && level.total > 0 && level.solved === level.total
    return { difficulty: d, entries: results.value.filter((e) => e.difficulty === d), level, done, folded: done && !opened.value.has(d) }
  }).filter((g) => g.entries.length),
)

/** Where a challenge opens: the language being practised, or the first it offers in site order. */
function linkLanguage(e: IndexEntry): Language {
  return openingLanguage(e.languages, practising.value)
}

type Status = { kind: 'solved' | 'tried' | 'new'; best: number | null; bestRun: BestRun | null }
/** Progress in the language this challenge opens in. */
function status(e: IndexEntry): Status {
  const row = work.value.get(`${e.id}/${linkLanguage(e)}`)
  if (!row) return { kind: 'new', best: null, bestRun: null }
  return { kind: row.best === 100 ? 'solved' : 'tried', best: row.best, bestRun: row.bestRun }
}

/** The help used on this challenge's latest solve in the language it opens in. */
function helpUsed(e: IndexEntry): Activity | undefined {
  const language = linkLanguage(e)
  return activity.value.find((a) => a.challengeId === e.id && a.revision === e.revision && a.language === language)
}

/** The challenges that offer the language being practised: the summary counts only these, so 100% is reachable. */
const eligible = computed(() => entries.value.filter((e) => e.languages.includes(practising.value)))
const solvedCount = computed(() => eligible.value.filter((e) => status(e).kind === 'solved').length)
const triedCount = computed(() => eligible.value.filter((e) => status(e).kind === 'tried').length)
const RING = 2 * Math.PI * 9

/** Guided paths lead the page, until the learner searches or filters for something else. */
const pathCards = computed(() => (q.value || difficulty.value || progressFilter.value ? [] : paths.value.map((p) => pathProgress(p, entries.value, progress.value)).filter((p) => p.steps.length)))

function choose(language: Language) {
  firstVisit.value = false
  practising.value = language
  void setSetting('preferredLanguage', language)
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Switches view and glides each challenge from its old place to its new one, so nothing jumps (FLIP). */
async function setView(next: View) {
  if (next === view.value) return
  void setSetting('catalogueView', next)
  const items = () => [...(groupsEl.value?.querySelectorAll<HTMLElement>('[data-flip]') ?? [])]
  const before = new Map(items().map((el) => [el.dataset.flip, el.getBoundingClientRect()]))
  view.value = next
  await nextTick()
  if (calm()) return
  const tall = innerHeight
  for (const el of items()) {
    const from = before.get(el.dataset.flip)
    const to = el.getBoundingClientRect()
    if (!from || (from.bottom < 0 && to.bottom < 0) || (from.top > tall && to.top > tall)) continue
    const dx = from.left - to.left
    const dy = from.top - to.top
    if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' })
  }
}

/** A soft light follows the pointer over each card. */
function spotlight(event: PointerEvent) {
  const row = (event.target as HTMLElement).closest<HTMLElement>('.row')
  if (!row) return
  const box = row.getBoundingClientRect()
  row.style.setProperty('--mx', `${event.clientX - box.left}px`)
  row.style.setProperty('--my', `${event.clientY - box.top}px`)
}

onMounted(async () => {
  try {
    const [index, records, pref, savedView] = await Promise.all([
      loadIndex(),
      allRecords(),
      getSetting<unknown>('preferredLanguage'),
      getSetting<unknown>('catalogueView'),
    ])
    entries.value = index.challenges
    paths.value = index.paths
    progress.value = records.progress
    activity.value = records.activity
    const { inProgress, solved } = yourWork(index.challenges, records.progress, records.drafts, records.attempts)
    work.value = new Map([...inProgress, ...solved].map((item) => [`${item.entry.id}/${item.language}`, item]))
    if (typeof pref === 'string' && (LANGUAGES as readonly string[]).includes(pref)) {
      practising.value = pref as Language
      firstVisit.value = false
    }
    introduction.value = firstVisit.value && route.fullPath === '/'
      && index.challenges.some(e => introIds.has(e.id))
      && !records.progress.length && !records.drafts.length && !records.attempts.length
      && !records.settings.some(s => s.key === 'introSeen' && s.value)
    if (savedView === 'list' || savedView === 'cards') view.value = savedView
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
  const y = savedScroll(route.fullPath)
  if (y) {
    await nextTick()
    scrollTo(0, y)
  }
})
</script>

<template>
  <div class="catalogue-page" :data-layout="view">
    <IntroductionDialog v-if="introduction" @dismiss="dismiss" @choose="choose" />
    <IntroductionDialog v-else-if="tutorial" :language="tutorial.language" :replay="tutorial.replay" @dismiss="tutorial = undefined" />
    <header class="head catalogue-banner" :data-testid="firstVisit ? 'welcome' : undefined">
      <h1>Challenges</h1>
      <template v-if="firstVisit">
        <p>Free LeetCode-style challenges. No account needed.</p>
        <h2>Which language do you want to practise?</h2>
      </template>
      <p v-else>Free LeetCode-style challenges. Pick a language to start.</p>
      <LanguagePicker :model-value="practising" :languages="LANGUAGE_ORDER" class="langbar" @update:model-value="choose" />
    </header>

    <div class="filters" role="search">
      <label class="search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <span class="visually-hidden">Filter challenges</span>
        <input
          type="search"
          placeholder="Search challenges or topics…"
          :value="q"
          autocomplete="off"
          data-testid="catalogue-search"
          @input="setQuery('q', ($event.target as HTMLInputElement).value)"
        />
        <kbd v-if="!q" aria-hidden="true" title="Open quick search">{{ shortcut('K') }}</kbd>
      </label>
      <SegmentedControl class="difficulty" :model-value="difficulty" :options="DIFFICULTY_OPTIONS" label="Difficulty" @update:model-value="setQuery('difficulty', $event)" />
      <label class="all-languages">
        <input type="checkbox" :checked="allLanguages" data-testid="all-languages" @change="setQuery('all', ($event.target as HTMLInputElement).checked ? '1' : '')" />
        All languages
      </label>
      <SegmentedControl :model-value="view" :options="VIEWS" label="View" class="view-switch" @update:model-value="setView" />
    </div>

    <!-- A path in another language is a one-line teaser, so the list isn't pushed down by a path you can't do here. -->
    <PathCard v-for="p in pathCards" :key="p.path.id" :progress="p" :compact="p.path.language !== practising" />

    <p v-if="loading" role="status">Loading challenges…</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <template v-else>
      <div class="meta">
        <div class="count-line">
          <p role="status" class="count" data-testid="catalogue-count">
            <strong>{{ results.length }}</strong> of {{ listed.length }} challenges<template v-if="!allLanguages"> in {{ LANGUAGE_NAMES[practising] }}</template>
          </p>
          <select v-if="work.size || progressFilter" aria-label="Filter by progress" :value="progressFilter" @change="setQuery('status', ($event.target as HTMLSelectElement).value)">
            <option value="">All progress</option>
            <option value="unsolved">Unsolved</option>
            <option value="in-progress">In progress</option>
            <option value="solved">Solved</option>
          </select>
        </div>
        <div class="summary" aria-label="Your progress" data-testid="catalogue-summary">
          <svg class="ring" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" class="track" />
            <circle cx="12" cy="12" r="9" class="fill" :stroke-dasharray="RING" :stroke-dashoffset="RING * (1 - solvedCount / Math.max(eligible.length, 1))" />
          </svg>
          <dl>
            <div>
              <dt>Solved in {{ LANGUAGE_NAMES[practising] }}</dt>
              <dd>{{ solvedCount }}<span class="of">/{{ eligible.length }}</span></dd>
            </div>
            <div>
              <dt>In progress</dt>
              <dd>{{ triedCount }}</dd>
            </div>
          </dl>
        </div>
      </div>
      <div v-if="results.length === 0" class="empty">
        <p>No challenges match these filters.</p>
        <button type="button" @click="router.replace({ query: {} })">Clear filters</button>
      </div>
      <div v-else ref="groupsEl" class="groups" data-testid="catalogue" @pointermove="spotlight">
        <section v-for="g in groups" :key="g.difficulty" class="group" :class="{ folded: g.folded }" :data-difficulty="g.difficulty" :aria-labelledby="`group-${g.difficulty}`">
          <h2 :id="`group-${g.difficulty}`">
            <!-- A finished level folds: then the whole heading is the button that opens it. -->
            <component
              :is="g.done ? 'button' : 'span'"
              class="group-title"
              v-bind="g.done ? { type: 'button', 'aria-expanded': !g.folded, 'aria-controls': `list-${g.difficulty}`, 'data-testid': `level-toggle-${g.difficulty}` } : {}"
              @click="g.done && toggleLevel(g.difficulty)"
            >
                <!-- The group says the difficulty once, so its rows don't repeat it. -->
                <span class="level" :data-d="g.difficulty" aria-hidden="true">
                  <svg v-if="g.difficulty === 'tutorial'" class="glyph" viewBox="0 0 24 24"><path d="M13 2c1 5-4 6-3 10 2 1 4-1 5-3 7 6 3 13-3 13S2 16 7 9c0 2 1 3 1 3-1-4 2-6 5-10Z" /></svg>
                  <svg v-else-if="g.difficulty === 'boss'" class="glyph" viewBox="0 0 24 24"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5L3 7Z" /></svg>
                  <svg v-else viewBox="0 0 19 12">
                    <rect
                      v-for="i in 4"
                      :key="i"
                      :x="(i - 1) * 5"
                      :y="9 - (i - 1) * 3"
                      width="3.2"
                      :height="3 + (i - 1) * 3"
                      rx="1"
                      :class="{ on: i <= (LEVEL_BARS[g.difficulty] ?? 0) }"
                    />
                  </svg>
                </span>
              {{ DIFFICULTY_LABELS[g.difficulty] }}
              <!-- Once anything's solved the count says how far through you are; before that, just how many there are. -->
              <span
                v-if="g.level.solved"
                class="n solved"
                :class="{ done: g.level.solved === g.level.total }"
                :title="`${g.level.solved} of ${g.level.total} ${DIFFICULTY_LABELS[g.difficulty]} challenges solved in ${LANGUAGE_NAMES[practising]}`"
                :data-testid="`level-progress-${g.difficulty}`"
              >
                <svg v-if="g.level.solved === g.level.total" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>{{ g.level.solved }}/{{ g.level.total }} solved
              </span>
              <span v-else class="n">{{ g.entries.length }}</span>
              <svg v-if="g.done" class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </component>
          </h2>
          <ul v-show="!g.folded" :id="`list-${g.difficulty}`" class="list">
            <li v-for="e in g.entries" :key="e.id" :data-flip="e.id" class="item">
              <div class="row" :data-testid="`challenge-${e.id}`">
                <ChallengeIcon :icon="e.icon" :topic="e.topics[0]" />
                <span class="txt">
                  <RouterLink :to="`/solve/${e.id}/${linkLanguage(e)}`" class="name" @click.capture="openTutorial($event, e)">{{ e.title }}</RouterLink>
                  <span class="desc">{{ e.summary }}</span>
                  <HelpTags :hint-used="helpUsed(e)?.hintUsed" :solution-revealed="helpUsed(e)?.solutionRevealed" class="row-tags" />
                </span>
                <span class="topics">
                  <span v-if="!e.languages.includes(practising)" class="tag only">{{ e.languages.map((l) => LANGUAGE_NAMES[l]).join(', ') }} only</span>
                  <span v-for="t in shownTopics(e.topics, practising).slice(0, 2)" :key="t" class="tag">{{ topicLabel(t) }}</span>
                </span>
                <span class="state" :class="{ partial: status(e).best !== null }" :data-s="status(e).kind" :data-testid="`status-${e.id}`" :title="status(e).kind === 'tried' && status(e).best !== null ? bestTitle(status(e).best!, status(e).bestRun) : undefined">
                  <template v-if="status(e).kind === 'solved'">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>Solved
                  </template>
                  <template v-else-if="status(e).kind === 'tried'">{{ status(e).best === null ? 'In progress' : bestLabel(status(e).best!, status(e).bestRun) }}</template>
                  <!-- Not started is the usual case: said to screen readers, quiet on screen, so Solved and Best stand out. -->
                  <span v-else class="visually-hidden">Not started</span>
                </span>
                <svg class="glyph open" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.head {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: clamp(13rem, 18vw, 19rem);
  padding-block: 1.125rem;
}
/*
 * The banner melts into the page (docs/decisions/2026-12-19-catalogue-banner.md):
 * no card, the art fades to transparent at its own edges, and the page top is the
 * art's cream (--banner-band in styles.css). Dark mode uses a version with the
 * paper cut out. Both come from docs/design/catalogue-banner/soften-edges.py.
 */
.head::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: -2rem -2rem -0.5rem auto;
  aspect-ratio: 2388 / 838;
  max-width: min(100% - 16rem, 84rem);
  background: url('../catalogue-banner-light.webp') right 60% / cover no-repeat;
  mask-image: linear-gradient(to right, transparent, black 14%);
}
[data-theme='dark'] .head::before {
  background-image: url('../catalogue-banner-dark.webp');
}
.head h1 {
  margin: 0;
  font-size: clamp(2.25rem, 3vw, 3rem);
  font-weight: 720;
  letter-spacing: -0.05em;
  line-height: 1.12;
}
.head h2,
.head p {
  font-size: 1rem;
  font-weight: 470;
  color: var(--muted);
  margin: 0.3125rem 0 0.875rem;
}
/* Six languages in two rows of three, each column as wide as its widest name, so the rows line up. */
.langbar {
  display: grid;
  grid-template-columns: repeat(3, auto);
  justify-content: start;
}
.langbar :deep(button) {
  height: 2.8rem;
  padding-inline: 0.7rem 1rem;
  font-size: 0.98rem;
  box-shadow: 0 1px 3px #02322b12;
  border-color: #17373728;
}
.langbar :deep(button[aria-checked='true']) {
  background: var(--accent);
  color: var(--surface);
}
.langbar :deep(button:hover) {
  border-color: var(--accent);
}
.langbar :deep(.language-badge) {
  width: 1.55rem;
  height: 1.55rem;
  font-size: 0.73rem;
}
.filters {
  display: flex;
  gap: clamp(0.7rem, 1.4vw, 2rem);
  align-items: center;
  margin: 2.25rem 0 1rem;
}
.search {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  height: 2.85rem;
  padding: 0 0.8rem;
  border-radius: var(--radius);
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--muted);
}
.search:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}
.search svg {
  width: 1.25rem;
  height: 1.25rem;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}
.search input {
  border: 0;
  outline: 0;
  padding: 0;
  min-width: 0;
  width: 100%;
}
.search input::placeholder {
  color: var(--muted);
}
kbd {
  border: 1px solid var(--border);
  border-radius: 5px;
  font: 500 0.76rem var(--font);
  background: var(--bg);
  padding: 0.15rem 0.4rem;
}
.all-languages {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.92rem;
  color: var(--muted);
  font-weight: 500;
  cursor: pointer;
}
.all-languages input {
  accent-color: var(--accent);
  width: 1.05rem;
  height: 1.05rem;
  margin: 0;
  cursor: pointer;
}
.view-switch {
  margin-left: auto;
}
.meta,
.summary,
.summary dl,
.summary dl div {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.meta {
  flex-wrap: wrap;
  justify-content: space-between;
  font-size: 0.92rem;
  color: var(--muted);
}
.count-line {
  display: flex;
  gap: 0.5rem 1rem;
  flex-wrap: wrap;
  align-items: center;
}
.count-line select {
  font: inherit;
  font-size: 0.9rem;
  color: var(--text);
  border: 1px solid var(--border-strong);
  background: var(--surface);
  border-radius: var(--radius);
  padding: 0.32rem 0.5rem;
  cursor: pointer;
}
.count, .summary dl, .summary dd {
  margin: 0;
}
.count strong, .summary dd {
  font-weight: 650;
  color: var(--text);
}
.summary dl {
  gap: 1.1rem;
  font-variant-numeric: tabular-nums;
}
.summary dl div + div {
  border-left: 1px solid var(--border-strong);
  padding-left: 1.1rem;
}
.ring {
  width: 1.35rem;
  height: 1.35rem;
  fill: none;
  transform: rotate(-90deg);
  stroke-width: 3;
}
.track {
  stroke: var(--border-strong);
}
.fill {
  stroke: var(--accent-bright);
}
.empty {
  padding: 3rem 0;
  text-align: center;
}
/* Folded levels sit side by side, so finishing a few doesn't leave a stack of near-empty lines. */
.groups {
  display: flex;
  flex-wrap: wrap;
  column-gap: 2.25rem;
}
.group {
  flex: 1 0 100%;
  min-width: 0;
  margin-top: 1.75rem;
}
.group.folded {
  flex: 0 0 auto;
}
.group.folded h2 {
  margin-bottom: 0;
}
.group h2 {
  margin: 0 0 0.85rem;
  font-size: 1.32rem;
  font-weight: 660;
  letter-spacing: -0.035em;
}
.group-title {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
}
button.group-title {
  cursor: pointer;
}
.chevron {
  width: 1.15rem;
  height: 1.15rem;
  fill: none;
  stroke: var(--muted);
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.15s;
}
[aria-expanded='false'] > .chevron {
  transform: rotate(-90deg);
}
button.group-title:hover .chevron {
  stroke: var(--accent);
}
.group .n {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  font-size: 0.82rem;
  letter-spacing: normal;
  font-weight: 600;
  color: var(--muted);
  background: color-mix(in srgb, var(--border) 70%, transparent);
  border-radius: 7px;
  padding: 0.06rem 0.46rem;
}
.group .n.solved {
  color: var(--accent);
  background: var(--accent-soft);
}
.group .n.done {
  color: var(--ok);
}
.group .n svg {
  width: 0.85rem;
  height: 0.85rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.level {
  display: inline-flex;
}
.level svg {
  width: 1.2rem;
}
.level[data-d='tutorial'] {
  color: #db701f;
}
.level[data-d='boss'] {
  color: #9b4fd1;
}
.level rect {
  fill: var(--border-strong);
}
.level rect.on {
  fill: var(--accent-bright);
}
.level[data-d='medium'] rect.on {
  fill: #e29430;
}
.level[data-d='hard'] rect.on {
  fill: #dd576d;
}
.list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
.row {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto auto;
  grid-template-areas: 'i t p s a';
  align-items: center;
  gap: 1rem;
  height: 100%;
  padding: 1.05rem 1.25rem;
  --row: var(--surface);
  background: var(--row);
  transition: background-color 0.18s, box-shadow 0.18s;
}
/* Solved shows at a glance down the list: the whole row turns green, not just its label. */
.row:has(.state[data-s='solved']) {
  --row: color-mix(in srgb, var(--ok) 9%, var(--surface));
}
/* The title supplies one accessible link for the whole row. */
.name::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
}
.name {
  font-size: 1.08rem;
  font-weight: 635;
  letter-spacing: -0.02em;
  text-decoration: none;
  color: var(--text);
}
.name:focus-visible {
  outline: none;
}
.row:has(.name:focus-visible) {
  outline: 3px solid var(--accent);
  outline-offset: -3px;
}
.txt {
  grid-area: t;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.2rem;
  overflow-wrap: anywhere;
}
.desc {
  color: var(--muted);
  font-size: 0.95rem;
}
.challenge-icon {
  grid-area: i;
}
.topics {
  grid-area: p;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.tag {
  color: var(--muted);
  background: var(--surface-2);
  font-size: 0.79rem;
  font-weight: 490;
  border-radius: 6px;
  padding: 0.18rem 0.55rem;
}
.tag::first-letter {
  text-transform: uppercase;
}
/* The usual grey fades into a solved row's green. */
.row:has(.state[data-s='solved']) .tag:not(.only) {
  background: var(--surface);
}
.tag.only {
  color: var(--accent);
  background: var(--accent-soft);
}
.open {
  grid-area: a;
  width: 1.1rem;
  color: var(--muted);
  transition: transform 0.18s;
}
.state {
  grid-area: s;
  display: inline-flex;
  gap: 0.25rem;
  align-items: center;
  color: var(--accent);
  font-size: 0.88rem;
  font-weight: 600;
  white-space: nowrap;
}
.state[data-s='tried'] { color: var(--muted); }
.state.partial[data-s='tried'] { color: var(--partial); }
.state[data-s='solved'] {
  padding: 0.14rem 0.65rem 0.14rem 0.5rem;
  border-radius: 999px;
  background: var(--ok);
  color: var(--bg);
}
.state svg {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.6;
}
.row:where(:has(.state[data-s='new'])) {
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  grid-template-areas: 'i t p a';
}
.state[data-s='new'] {
  position: absolute;
  grid-area: auto;
}
[data-layout='list'] .list {
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
  overflow: clip;
  background: var(--border);
  gap: 1px;
}
@media (min-width: 85rem) {
  [data-layout='list'] .group .list {
    border: none;
    background: none;
    box-shadow: none;
    gap: 0 1rem;
    overflow: visible;
  }
  [data-layout='list'] .group .item {
    overflow: clip;
    border: 1px solid var(--border);
    border-top: none;
    &:nth-child(-n+2) { border-top: 1px solid var(--border); border-radius: var(--radius-lg) var(--radius-lg) 0 0; }
    &:nth-last-child(-n+2) { border-bottom-left-radius: var(--radius-lg); border-bottom-right-radius: var(--radius-lg); }
  }
}
.row:hover,
.row:focus-within {
  background: color-mix(in srgb, var(--accent) 4%, var(--row));
}
.row:hover .name, .row:hover .open {
  color: var(--accent);
}
.row:hover .open {
  transform: translateX(3px);
}
@media (min-width: 85rem) {
  [data-layout='list'] .list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  [data-layout='list'] .item:only-child { grid-column: 1 / -1; }
  [data-layout='list'] .topics {
    max-width: 9rem;
    justify-content: flex-end;
  }
}
@media (min-width: 85rem) and (max-width: 103rem) {
  [data-layout='list'] .row {
    gap: 0.8rem;
  }
  [data-layout='list'] .topics {
    max-width: 7.5rem;
  }
}
[data-layout='cards'] .list {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 21rem), 1fr));
  gap: 1rem;
  border: 0;
  box-shadow: none;
  background: transparent;
  overflow: visible;
}
[data-layout='cards'] .row {
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 0.9rem;
  align-items: start;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
  padding: 1.2rem;
  grid-template-areas: 'i s a' 't t t' 'p p p';
  grid-template-rows: auto 1fr auto;
}
[data-layout='cards'] .state {
  justify-self: end;
}
[data-layout='cards'] .open {
  margin-top: 0.24rem;
}
[data-layout='cards'] .topics {
  padding-left: 0;
}
[data-layout='cards'] .row:hover {
  border-color: var(--accent-bright);
  box-shadow: var(--shadow), inset 0 0 0 1px var(--accent-bright);
  background: radial-gradient(310px circle at var(--mx, 50%) var(--my, 50%), var(--accent-soft), transparent), var(--row);
}
/* Wide screens: the art reaches in under the language buttons, so there's no gap in the middle. */
@media (min-width: 100rem) {
  .head {
    min-height: clamp(17rem, 19vw, 26rem);
  }
  /* Cropping, if any, comes mostly off the faded sky, never the ground. */
  .head::before {
    left: 22rem;
    aspect-ratio: auto;
    max-width: none;
    mask-image: linear-gradient(to right, transparent, #0006 12%, black 30%);
  }
}
@media (min-width: 110rem) {
  .name {
    font-size: 1.17rem;
  }
  .desc, .meta {
    font-size: 1.02rem;
  }
  .tag {
    font-size: 0.86rem;
  }
  .group h2 {
    font-size: 1.45rem;
  }
  [data-layout='list'] .topics {
    max-width: 12.5rem;
  }
}
@media (max-width: 72rem) {
  .filters {
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  .difficulty {
    order: 1;
    flex: 1 0 100%;
  }
  .search kbd {
    display: none;
  }
}
@media (55rem < width <= 74.375rem) {
  .head {
    min-height: clamp(11rem, 17vw, 13rem);
  }
  .head::before {
    inset: -1.25rem -1rem -0.25rem auto;
    max-width: calc(100% - 19rem);
  }
  .head :is(h2, p) {
    max-width: 20rem;
    font-size: 0.875rem;
    margin: 0.25rem 0 0.75rem;
  }
  .langbar :deep(button) {
    padding-inline: 0.5625rem;
    font-size: 0.875rem;
  }
}
@media (max-width: 55rem) {
  .head {
    padding: 0 0 0.875rem;
  }
  .head::before {
    position: relative;
    order: -1;
    inset: auto;
    max-width: none;
    margin: -0.5rem -0.875rem 0.3125rem;
    mask-image: none;
  }
  .head h1 {
    font-size: 1.65rem;
  }
  .head :is(h2, p) {
    font-size: 0.875rem;
    margin: 0.1875rem 0 0.6875rem;
  }
}
@media (max-width: 44rem) {
  .langbar {
    grid-template-columns: repeat(3, 1fr);
    gap: 0.3rem;
  }
  .langbar :deep(button) {
    justify-content: center;
    height: 2.5rem;
    padding: 0 0.35rem;
    gap: 0.35rem;
    font-size: 0.84rem;
  }
  .langbar :deep(.language-badge) {
    width: 1.25rem;
    height: 1.25rem;
    font-size: 0.63rem;
  }
  .filters {
    margin: 1rem 0 0.8rem;
  }
  .search {
    flex-basis: 100%;
  }
  .meta {
    font-size: 0.85rem;
  }
  .summary dl {
    gap: 0.6rem;
  }
  .summary dl div + div {
    padding-left: 0.6rem;
  }
  .group {
    margin-top: 1.2rem;
  }
  .groups {
    column-gap: 1.25rem;
  }
  .group.folded {
    margin-top: 0.8rem;
  }
  .group.folded h2 {
    font-size: 1.1rem;
  }
  /* The status gets its own column under the title, so a long one ("4 of 5 tests failing") doesn't widen the chevron's and squeeze the title. */
  [data-layout='list'] .list .row {
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    grid-template-areas: 'i t t a' 'i p s s';
    padding: 0.9rem;
    gap: 0.55rem 0.75rem;
    align-items: start;
  }
  [data-layout='list'] .list .topics {
    padding: 0;
  }
  .challenge-icon {
    width: 2.3rem;
    height: 2.3rem;
  }
  .desc {
    font-size: 0.9rem;
  }
  .name {
    font-size: 1rem;
  }
  .open {
    margin-top: 0.15rem;
  }
}
@media (max-width: 34rem) {
  .langbar :deep(.language-badge) {
    display: none;
  }
}
</style>
