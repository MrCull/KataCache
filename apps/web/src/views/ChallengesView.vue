<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { DIFFICULTIES, LANGUAGES, type Difficulty, type Language } from '@practice/judge'
import { loadIndex, search, type IndexEntry } from '../content/catalogue.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import { allActivity, allProgress, getSetting, setSetting, type Activity, type Progress } from '../storage/db.ts'
import { dayStreak } from '../shell/streak.ts'
import HelpTags from '../components/HelpTags.vue'
import { shortcut } from '../shell/platform.ts'
import { rememberCatalogue, savedScroll } from '../shell/catalogueLink.ts'
import ChallengeIcon from '../components/ChallengeIcon.vue'
import LanguagePicker from '../components/LanguagePicker.vue'
import SegmentedControl from '../components/SegmentedControl.vue'
import PathCard from '../components/PathCard.vue'
import { pathProgress, type GuidedPath } from '../content/paths.ts'

const route = useRoute()
const router = useRouter()

type View = 'list' | 'cards'
const VIEWS = [
  { value: 'list', label: 'List view', icon: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01' },
  { value: 'cards', label: 'Card view', icon: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z' },
] as const
const DIFFICULTY_LABELS: Record<Difficulty, [one: string, group: string]> = {
  'warm-up': ['Warm-up', 'Warm-ups'],
  easy: ['Easy', 'Easy'],
  medium: ['Medium', 'Medium'],
  hard: ['Hard', 'Hard'],
}
/** JavaScript first for newcomers (docs/decisions/2026-12-14-javascript-default.md). */
const WELCOME_ORDER: Language[] = ['javascript', 'typescript', 'csharp']
const DIFFICULTY_OPTIONS = [{ value: '', label: 'All' }, ...DIFFICULTIES.map((d) => ({ value: d, label: DIFFICULTY_LABELS[d][0] }))]

const entries = shallowRef<IndexEntry[]>([])
const paths = shallowRef<GuidedPath[]>([])
const progress = shallowRef<Progress[]>([])
const activity = shallowRef<Activity[]>([])
const error = ref<string | null>(null)
const loading = ref(true)
/** JavaScript first (docs/decisions/2026-12-14-javascript-default.md); the last language a learner chose wins after that. */
const practising = ref<Language>('javascript')
const view = ref<View>('list')
/** No language saved yet: ask first, before anything else (docs/decisions/2026-12-14-visual-design.md). */
const firstVisit = ref(false)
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
const onCatalogue = () => route.path === '/challenges'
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
const results = computed(() => search(listed.value, q.value).filter((e) => !difficulty.value || e.difficulty === difficulty.value))
/** In difficulty order, then by title, as the content build sorts them. */
const groups = computed(() =>
  DIFFICULTIES.map((d) => ({ difficulty: d, entries: results.value.filter((e) => e.difficulty === d) })).filter((g) => g.entries.length),
)

/** Where a challenge opens: the language being practised, or its first language if it doesn't offer that one. */
function linkLanguage(e: IndexEntry): Language {
  return e.languages.includes(practising.value) ? practising.value : e.languages[0]!
}

type Status = { kind: 'solved' | 'tried' | 'new'; best: number | null }
/** Progress in the language this challenge opens in. */
function status(e: IndexEntry): Status {
  const language = linkLanguage(e)
  const row = progress.value.find((p) => p.challengeId === e.id && p.revision === e.revision && p.language === language)
  if (!row) return { kind: 'new', best: null }
  return { kind: row.best === 100 ? 'solved' : 'tried', best: row.best }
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
const pathCards = computed(() => (q.value || difficulty.value ? [] : paths.value.map((p) => pathProgress(p, entries.value, progress.value)).filter((p) => p.steps.length)))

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
    const [index, rows, help, pref, savedView] = await Promise.all([
      loadIndex(),
      allProgress(),
      allActivity(),
      getSetting<unknown>('preferredLanguage'),
      getSetting<unknown>('catalogueView'),
    ])
    entries.value = index.challenges
    paths.value = index.paths
    progress.value = rows
    activity.value = help
    if (typeof pref === 'string' && (LANGUAGES as readonly string[]).includes(pref)) practising.value = pref as Language
    else firstVisit.value = true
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
    <section v-if="firstVisit" class="welcome" aria-labelledby="welcome-heading" data-testid="welcome">
      <h2 id="welcome-heading">Which language do you want to practise?</h2>
      <p>Every challenge opens in it. You can switch any time, here or on a challenge.</p>
      <LanguagePicker :model-value="practising" :languages="WELCOME_ORDER" class="welcome-picker" @update:model-value="choose" />
    </section>

    <!-- The language sits beside the heading and the filters right under it, so the first challenges show without scrolling. -->
    <div class="head">
      <h1>Challenges</h1>
      <LanguagePicker v-if="!firstVisit" :model-value="practising" :languages="LANGUAGES" class="langbar" @update:model-value="choose">
        <span class="lbl" aria-hidden="true">I'm practising</span>
      </LanguagePicker>
    </div>

    <div class="filters" role="search">
      <label class="search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <span class="visually-hidden">Filter challenges</span>
        <input
          type="search"
          :placeholder="`Filter, or press ${shortcut('K')} anywhere`"
          :value="q"
          autocomplete="off"
          data-testid="catalogue-search"
          @input="setQuery('q', ($event.target as HTMLInputElement).value)"
        />
      </label>
      <SegmentedControl :model-value="difficulty" :options="DIFFICULTY_OPTIONS" label="Difficulty" @update:model-value="setQuery('difficulty', $event)" />
      <label class="all-languages">
        <input type="checkbox" :checked="allLanguages" data-testid="all-languages" @change="setQuery('all', ($event.target as HTMLInputElement).checked ? '1' : '')" />
        Show all languages
      </label>
      <SegmentedControl :model-value="view" :options="VIEWS" label="View" class="view-switch" @update:model-value="setView" />
    </div>

    <!-- A path in another language is a one-line teaser, so the list isn't pushed down by a path you can't do here. -->
    <PathCard v-for="p in pathCards" :key="p.path.id" :progress="p" :compact="p.path.language !== practising" />

    <p v-if="loading" role="status">Loading challenges…</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <template v-else>
      <div class="meta">
        <p role="status" class="count" data-testid="catalogue-count">
          {{ results.length }} of {{ listed.length }} challenges<template v-if="!allLanguages"> in {{ LANGUAGE_NAMES[practising] }}</template>
        </p>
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
            <div>
              <dt>Day streak</dt>
              <dd>{{ dayStreak }}</dd>
            </div>
          </dl>
        </div>
      </div>
      <div v-if="results.length === 0" class="empty">
        <p>No challenges match these filters.</p>
        <button type="button" @click="router.replace({ query: {} })">Clear filters</button>
      </div>
      <div v-else ref="groupsEl" class="groups" data-testid="catalogue" @pointermove="spotlight">
        <section v-for="g in groups" :key="g.difficulty" class="group" :aria-labelledby="`group-${g.difficulty}`">
          <h2 :id="`group-${g.difficulty}`">
            <!-- The group says the difficulty once, so its rows don't repeat it. -->
            <span class="level" :data-d="g.difficulty" aria-hidden="true">
              <svg viewBox="0 0 14 12">
                <rect
                  v-for="i in 3"
                  :key="i"
                  :x="(i - 1) * 5"
                  :y="8 - (i - 1) * 4"
                  width="3.2"
                  :height="4 + (i - 1) * 4"
                  rx="1"
                  :class="{ on: i <= { 'warm-up': 1, easy: 1, medium: 2, hard: 3 }[g.difficulty] }"
                />
              </svg>
            </span>
            {{ DIFFICULTY_LABELS[g.difficulty][1] }} <span class="n">{{ g.entries.length }}</span>
          </h2>
          <ul class="list">
            <li v-for="e in g.entries" :key="e.id" :data-flip="e.id" class="item">
              <div class="row" :data-testid="`challenge-${e.id}`">
                <ChallengeIcon :icon="e.icon" :topic="e.topics[0]" />
                <span class="txt">
                  <RouterLink :to="`/solve/${e.id}/${linkLanguage(e)}`" class="name">{{ e.title }}</RouterLink>
                  <span class="desc">{{ e.summary }}</span>
                  <HelpTags :hint-used="helpUsed(e)?.hintUsed" :solution-revealed="helpUsed(e)?.solutionRevealed" class="row-tags" />
                </span>
                <span class="topics">
                  <span v-if="!e.languages.includes(practising)" class="tag only">{{ e.languages.map((l) => LANGUAGE_NAMES[l]).join(', ') }} only</span>
                  <span v-for="t in e.topics.filter((t) => t !== 'warm-up').slice(0, 2)" :key="t" class="tag">{{ t.replaceAll('-', ' ') }}</span>
                </span>
                <span class="state" :data-s="status(e).kind" :data-testid="`status-${e.id}`">
                  <template v-if="status(e).kind === 'solved'">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>Solved
                  </template>
                  <template v-else-if="status(e).kind === 'tried'">Best {{ status(e).best }}</template>
                  <!-- Not started is the usual case: said to screen readers, quiet on screen, so Solved and Best stand out. -->
                  <span v-else class="visually-hidden">Not started</span>
                </span>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.welcome {
  margin-top: 1.25rem;
  padding: 1.5rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border);
  background:
    radial-gradient(600px circle at 0 0, var(--accent-soft), transparent 60%),
    var(--surface);
  animation: welcome-in 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.welcome h2 {
  margin: 0;
  font-size: 1.35rem;
  letter-spacing: -0.03em;
}
.welcome p {
  margin: 0.35rem 0 1rem;
  color: var(--muted);
}
.welcome-picker :deep(button) {
  height: 3.25rem;
  padding: 0 1.2rem 0 0.7rem;
  font-size: 1rem;
}
.welcome-picker :deep(.language-badge) {
  width: 1.9rem;
  height: 1.9rem;
  font-size: 0.8rem;
}
@keyframes welcome-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
.lbl {
  color: var(--muted);
  font-weight: 500;
  margin-right: 0.4rem;
}
.head {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 0 1rem;
}
h1 {
  margin: 0;
  font-size: clamp(1.9rem, 4.2vw, 2.75rem);
  line-height: 1.05;
  letter-spacing: -0.045em;
  font-weight: 650;
}
.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-top: 1rem;
}
/* Progress is one quiet line beside the count, not a panel above the list. */
.summary {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: var(--muted);
}
.ring {
  width: 1.1rem;
  height: 1.1rem;
  transform: rotate(-90deg);
  fill: none;
  stroke-width: 4;
}
.ring .track {
  stroke: var(--surface-2);
}
.ring .fill {
  stroke: var(--ok);
  stroke-linecap: round;
  transition: stroke-dashoffset 0.6s;
}
.summary dl {
  display: flex;
  gap: 1rem;
  margin: 0;
}
.summary dl div {
  display: flex;
  gap: 0.3rem;
}
.summary dt::after {
  content: ':';
}
.summary dd {
  margin: 0;
  font-weight: 650;
  color: var(--text);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  align-items: center;
}
.search {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1 1 15rem;
  max-width: 22rem;
  height: 2.4rem;
  padding: 0 0.75rem;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
}
.search:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}
.search svg {
  width: 1rem;
  height: 1rem;
  flex: none;
  fill: none;
  stroke: var(--muted);
  stroke-width: 2;
  stroke-linecap: round;
}
.search input {
  border: 0;
  background: none;
  outline: 0;
  width: 100%;
  font-size: 1rem;
}
.all-languages {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.9rem;
  color: var(--muted);
  cursor: pointer;
}
.all-languages input {
  accent-color: var(--text);
  margin: 0;
}
.view-switch {
  margin-left: auto;
}
.count {
  color: var(--muted);
  font-size: 0.85rem;
  margin: 0;
}
.empty {
  padding: 2rem 0;
}

.group {
  margin-top: 1.4rem;
}
.group h2 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.group .n {
  font-weight: 500;
  color: var(--muted);
  font-size: 0.85rem;
}
.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
}
.row {
  position: relative;
  isolation: isolate;
}
/* The title link covers the whole card, so the card is one click target with one name. */
.name::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  z-index: 1;
}
.name {
  color: var(--text);
  text-decoration: none;
  font-weight: 650;
  letter-spacing: -0.015em;
}
.name:focus-visible {
  outline: none;
}
.row:has(.name:focus-visible) {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
}
.txt {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}
.row-tags {
  margin-top: 0.3rem;
}
.desc {
  align-self: stretch;
  color: var(--muted);
  font-size: 0.85rem;
}
.topics {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.tag {
  font-size: 0.75rem;
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--muted);
  white-space: nowrap;
}
.tag.only {
  background: none;
  box-shadow: inset 0 0 0 1px var(--border-strong);
  color: var(--text);
}
.level,
.state {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.82rem;
  color: var(--muted);
  white-space: nowrap;
}
.level svg {
  width: 14px;
  height: 12px;
}
.level rect {
  fill: var(--border-strong);
}
.level[data-d='warm-up'] rect.on {
  fill: var(--ok);
}
.level rect.on {
  fill: var(--text);
}
.group h2 .level {
  margin-right: 0.1rem;
}
/* Only progress shows: Solved in green, a best score in plain text. Orange is kept for the main action. */
.state[data-s='solved'] {
  color: var(--ok);
  font-weight: 600;
}
.state[data-s='tried'] {
  justify-self: start;
  color: var(--text);
  font-weight: 600;
  padding: 0.1rem 0.55rem;
  border-radius: 999px;
  background: var(--surface-2);
}
.state svg {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* The pointer's light: a soft glow inside the card and a brighter edge. */
.row::before,
.row::after {
  content: '';
  position: absolute;
  pointer-events: none;
  border-radius: inherit;
  opacity: 0;
  transition: opacity 0.3s;
  z-index: -1;
}
.row::before {
  inset: 0;
  background: radial-gradient(260px circle at var(--mx, 50%) var(--my, 50%), color-mix(in srgb, var(--text) 5%, transparent), transparent 70%);
}
.row::after {
  inset: -1px;
  padding: 1px;
  background: radial-gradient(180px circle at var(--mx, 50%) var(--my, 0), color-mix(in srgb, var(--text) 45%, transparent), transparent 70%);
  mask:
    linear-gradient(#000 0 0) content-box exclude,
    linear-gradient(#000 0 0);
  z-index: 0;
}
.row:hover::before,
.row:hover::after {
  opacity: 1;
}

/* List view: flat rows divided by hairlines, so the icons carry the colour. */
[data-layout='list'] .list {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
[data-layout='list'] .item + .item {
  border-top: 1px solid var(--border);
}
[data-layout='list'] .row {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr) auto 6.5rem;
  align-items: center;
  gap: 0.9rem;
  padding: 0.6rem 0.85rem;
  transition: background-color 0.15s;
}
[data-layout='list'] .item:first-child .row {
  border-radius: var(--radius) var(--radius) 0 0;
}
[data-layout='list'] .item:last-child .row {
  border-radius: 0 0 var(--radius) var(--radius);
}
[data-layout='list'] .item:only-child .row {
  border-radius: var(--radius);
}
[data-layout='list'] .row:hover {
  background: var(--surface-2);
}
[data-layout='list'] .row:hover .tag:not(.only) {
  background: var(--surface);
}
[data-layout='list'] .row::after {
  display: none;
}
[data-layout='list'] .desc {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/*
 * Wide screens: each group's rows flow into two columns, read across, so the
 * catalogue uses the browsing width without stretching rows to 1500px
 * (docs/decisions/2026-12-16-page-widths.md).
 */
@media (min-width: 87.5rem) {
  [data-layout='list'] .list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  [data-layout='list'] .item + .item {
    border-top: 0;
  }
  [data-layout='list'] .item:nth-child(n + 3) {
    border-top: 1px solid var(--border);
  }
  [data-layout='list'] .item:nth-child(odd) {
    border-right: 1px solid var(--border);
  }
  [data-layout='list'] .item .row,
  [data-layout='list'] .item:only-child .row {
    border-radius: 0;
  }
  [data-layout='list'] .item:first-child .row {
    border-top-left-radius: var(--radius);
  }
  [data-layout='list'] .item:nth-child(2) .row {
    border-top-right-radius: var(--radius);
  }
  [data-layout='list'] .item:nth-child(odd):nth-last-child(-n + 2) .row {
    border-bottom-left-radius: var(--radius);
  }
  [data-layout='list'] .item:nth-child(even):last-child .row {
    border-bottom-right-radius: var(--radius);
  }
}

/* Card view: a grid of tiles. */
[data-layout='cards'] .list {
  grid-template-columns: repeat(auto-fill, minmax(15.5rem, 1fr));
  gap: 0.9rem;
}
[data-layout='cards'] .row {
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-areas: 'i i' 't t' 'p s';
  grid-template-rows: auto auto 1fr auto;
  align-items: start;
  gap: 0.6rem;
  height: 100%;
  padding: 1.1rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  transition:
    transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 0.3s,
    border-color 0.3s;
}
[data-layout='cards'] .row:hover {
  transform: translateY(-3px);
  border-color: var(--border-strong);
  box-shadow: 0 16px 36px -22px rgba(20, 20, 40, 0.35);
}
[data-layout='cards'] .challenge-icon {
  grid-area: i;
  width: 3.2rem;
  height: 3.2rem;
  border-radius: 15px;
}
[data-layout='cards'] .txt {
  grid-area: t;
  align-self: start;
}
[data-layout='cards'] .name {
  font-size: 1.05rem;
}
[data-layout='cards'] .topics {
  grid-area: p;
}
[data-layout='cards'] .topics {
  align-self: start;
}
[data-layout='cards'] .state {
  grid-area: s;
  justify-self: end;
  align-self: end;
}
.challenge-icon {
  transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.row:hover .challenge-icon {
  transform: rotate(-7deg) scale(1.07);
}

@media (max-width: 40rem) {
  .lbl {
    flex-basis: 100%;
  }
  .langbar :deep(.language-badge) {
    display: none;
  }
  [data-layout='list'] .row {
    grid-template-columns: 2.5rem minmax(0, 1fr) auto;
  }
  [data-layout='list'] .topics {
    display: none;
  }
  [data-layout='cards'] .list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.6rem;
  }
  [data-layout='cards'] .row {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'i' 't' 's';
    grid-template-rows: auto 1fr auto;
    padding: 0.9rem;
  }
  [data-layout='cards'] .topics {
    display: none;
  }
  [data-layout='cards'] .state {
    justify-self: start;
  }
  [data-layout='cards'] .challenge-icon {
    width: 2.6rem;
    height: 2.6rem;
  }
  .search {
    flex-basis: 100%;
    max-width: none;
  }
}
</style>
