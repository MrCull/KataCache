<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { LANGUAGES, csharpHarness, csharpNeedsEfCore, entryParameters, declarationsFor, isStarter, starterFor, usingEdit, type FunctionStyle, type Language } from '@practice/judge'
import { findEntry, loadIndex, loadPack, suggestions, topicMatch, type TopicMatch, type ChallengePack, type IndexEntry } from '../content/catalogue.ts'
import ProblemPane from '../components/ProblemPane.vue'
import NamespaceMenu from '../components/NamespaceMenu.vue'
import ResultsPanel from '../components/ResultsPanel.vue'
import CompletionPanel from '../components/CompletionPanel.vue'
import NextActions from '../components/NextActions.vue'
import FunctionStyleToggle from '../components/FunctionStyleToggle.vue'
import ReportProblem from '../components/ReportProblem.vue'
import CodeEditor from '../editor/CodeEditor.vue'
import SplitHandle from '../components/SplitHandle.vue'
import ChallengeIcon from '../components/ChallengeIcon.vue'
import LanguagePicker from '../components/LanguagePicker.vue'
import { shortcut } from '../shell/platform.ts'
import PlainEditor from '../editor/PlainEditor.vue'
import { pathFor, pathProgress, type PathProgress } from '../content/paths.ts'
import { allProgress, attemptsFor, clearActivity, deleteDraft, getDraft, getProgress, getSetting, recordHelp, requestPersistence, setSetting, type Attempt, type Help } from '../storage/db.ts'
import { refreshStreak } from '../shell/streak.ts'
import { example, takeLesson } from '../workspace/introduction.ts'
import { useRun, warmUp, type RunLanguage } from '../workspace/useRun.ts'
import { activeClock } from '../workspace/activity.ts'
import { useDraft, type DraftKey } from '../workspace/useDraft.ts'
import { LANGUAGE_NAMES, LANGUAGE_ORDER } from '../content/languages.ts'
import { shownTopics, topicLabel } from '../content/topics.ts'
import { refreshResume, rememberOpened } from '../shell/lastOpened.ts'
import { bestLabel, bestRunOf, bestTitle, scoredBest, type BestRun } from '../workspace/yourWork.ts'
import { catalogueLink } from '../shell/catalogueLink.ts'
import { preferredStyle, rememberStyle, switchStyle } from '../workspace/functionStyle.ts'
import { firstFailing } from '../workspace/report.ts'
import { runStatus } from '../workspace/runStatus.ts'
import { runProgress } from '../workspace/runProgress.ts'
import { runner } from '../runner/session.ts'
import { track } from '../analytics.ts'
import { challengeTitle } from '../seo.ts'

const props = defineProps<{ id: string; language: string }>()
const router = useRouter()

/** Languages that can run today. */
const RUNNABLE: Language[] = ['csharp', 'java', 'javascript', 'python', 'sql', 'typescript']
const EXTENSIONS: Record<Language, string> = { csharp: 'cs', java: 'java', javascript: 'js', python: 'py', sql: 'sql', typescript: 'ts' }

type Load =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; entry: IndexEntry; pack: ChallengePack; language: Language }
const load = shallowRef<Load>({ kind: 'loading' })
/** Best score of a run that reached the tests: compile errors don't count (docs/decisions/2026-12-16-resume-state.md). */
const best = ref<number | null>(null)
/** The tests the best run passed, out of how many, for the label. */
const bestRun = ref<BestRun | null>(null)
/** The newest saved run of this challenge and language, as it was when the page opened. */
const lastAttempt = shallowRef<Attempt | null>(null)
/** Narrow screens show one pane at a time. */
const pane = ref<'problem' | 'code'>('problem')
const problemRef = ref<InstanceType<typeof ProblemPane> | null>(null)
const editorRef = ref<InstanceType<typeof CodeEditor> | InstanceType<typeof PlainEditor> | null>(null)
const { state, resultSource, savedSource, run, stop, clear, busy } = useRun()
/** Active solve time (docs/decisions/2026-12-13-completion-stats.md). */
const clock = activeClock()
const next = shallowRef<IndexEntry | null>(null)
const alternative = shallowRef<IndexEntry | null>(null)
const milestone = ref(false)
const replay = ref(false)
const lessonCode = ref<string>()
const lesson = ref(false)
const demonstrating = ref(false)
const related = shallowRef<TopicMatch | null>(null)
/** Wide screens: the editor's share of the height it splits with Results (docs/decisions/2026-12-16-results-beside-the-code.md). */
const savedSplit = ref<number>()
const problemBox = ref<HTMLElement>()
const codeBox = ref<HTMLElement>()
const problemShare = ref(0.42)
const wrapLines = ref(true)
const editorReady = ref(false)
void getSetting<number>('problemShare').then((value) => {
  if (typeof value === 'number' && value >= 0.36 && value <= 0.56) problemShare.value = value
}).catch(() => undefined)
void getSetting<boolean>('wrapLines').then((value) => {
  if (typeof value === 'boolean') wrapLines.value = value
}).catch(() => undefined)

function toggleWrap() {
  wrapLines.value = !wrapLines.value
  void setSetting('wrapLines', wrapLines.value)
}
const expanded = ref(false)
const expandLabel = computed(() => expanded.value ? 'Restore editor' : 'Expand test results')
const editorBox = ref<HTMLElement | null>(null)
const resultsBox = ref<HTMLElement | null>(null)
void getSetting<number>('editorSplit').then((v) => {
  if (typeof v === 'number' && v >= 0.15 && v <= 0.85) savedSplit.value = v
}).catch(() => undefined)
/** The guided path this challenge is a step of, in this language, as it stood when it opened. */
const path = shallowRef<PathProgress | null>(null)
const pathStep = computed(() => (path.value ? path.value.steps.findIndex((s) => s.entry.id === props.id) + 1 : 0))
/** Once this step is solved: the path's first other step still to do, or null when it was the last. */
const pathNext = computed(() => path.value?.steps.find((s) => !s.solved && s.entry.id !== props.id)?.entry ?? null)

// Monaco doesn't support mobile browsers: phones get a plain editor.
const usePlainEditor = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches

// Keep pending edits tied to the language that opened the draft, even when
// the route changes before the autosave timer fires.
const language = computed(() => load.value.kind === 'ready' ? load.value.language : props.language as Language)
const editorLanguage = computed(() => (knownLanguage.value ? language.value : 'javascript'))
const knownLanguage = computed(() => (LANGUAGES as readonly string[]).includes(props.language))
const pack = computed(() => (load.value.kind === 'ready' ? load.value.pack : null))
// Query starters include a full method signature and a projection. Give them a little more height.
const split = computed({
  get: () => savedSplit.value ?? (pack.value?.meta.entry.kind === 'query' ? 0.6 : 0.5),
  set: (value: number) => { savedSplit.value = value },
})
const declared = computed(() => pack.value?.meta.languages ?? [])
const pickerLanguages = computed(() => LANGUAGE_ORDER.filter((l) => declared.value.includes(l)))
const runnable = computed(
  () => knownLanguage.value && declared.value.includes(language.value) && RUNNABLE.includes(language.value),
)
const banned = computed(() => pack.value?.meta.bannedNamespaces ?? [])
const draftKey = computed<DraftKey | null>(() => (pack.value && !replay.value ? [pack.value.meta.id, pack.value.meta.revision, language.value] : null))
/** The untouched starter isn't saved as a draft, so Progress lists only real work. An emptied editor is kept. */
const untouched = (code: string) => pack.value !== null && code.trim() !== '' && isStarter(pack.value.meta, language.value, code)
const { source, saveState, saveText, persist, onChange, flush, loaded: loadedDraft } = useDraft(draftKey, clock, untouched)
/** The case a problem report names: the first one that didn't pass in the visible results. */
const failing = computed(() => (state.value.kind === 'complete' ? firstFailing(state.value.result.cases) : null))
const stale = computed(() => resultSource.value !== null && resultSource.value !== source.value)
const status = computed(() => runStatus(state.value))
const elapsedMs = ref(0)
const elapsed = computed(() => Math.floor(elapsedMs.value / 1000))
watch(busy, (running, _, onCleanup) => {
  if (!running) return
  const start = performance.now()
  elapsedMs.value = 0
  const timer = window.setInterval(() => {
    elapsedMs.value = performance.now() - start
  }, 250)
  onCleanup(() => clearInterval(timer))
})
const progress = computed(() => runProgress(state.value, elapsedMs.value))
const exampleIds = computed(() => pack.value?.cases.filter((c) => c.group === 'example').map((c) => c.id) ?? [])
/** This exact code has already been tested and saved: running it again would only repeat the attempt. */
const unchanged = computed(() => savedSource.value === source.value)
/** Before this visit's first run, Results summarise the last saved one. */
const lastRun = computed(() => (lastAttempt.value ? { attempt: lastAttempt.value, best: best.value, bestRun: bestRun.value, changed: lastAttempt.value.source !== source.value } : null))
const modelUri = computed(() =>
  pack.value ? `file:///${pack.value.meta.id}/r${pack.value.meta.revision}/${replay.value ? 'practice' : 'solution'}.${EXTENSIONS[language.value] ?? 'js'}` : '',
)

let opening = 0
async function open() {
  const request = ++opening
  const { id, language: requested } = props
  const sameChallenge = pack.value?.meta.id === id
  const intro = takeLesson(id, requested)
  const saving = flush()
  clear()
  load.value = { kind: 'loading' }
  await saving
  if (opening !== request) return
  void refreshResume()
  replay.value = false
  lesson.value = !!intro
  lessonCode.value = undefined
  if (!sameChallenge) pane.value = intro ? 'code' : 'problem'
  expanded.value = false
  lastAttempt.value = null
  editorReady.value = false
  best.value = null
  bestRun.value = null
  try {
    const entry = await findEntry(id)
    if (opening !== request) return
    if (!entry) return void (load.value = { kind: 'missing' })
    const [loaded, index, records] = await Promise.all([loadPack(entry), loadIndex(), allProgress()])
    if (opening !== request) return
    const lang = requested as Language
    const options = suggestions(index.challenges, entry, lang, records)
    next.value = options.next
    alternative.value = options.alternative
    milestone.value = options.milestone
    const onPath = pathFor(index.paths, entry.id, requested)
    path.value = onPath ? pathProgress(onPath, index.challenges, records) : null
    related.value = onPath ? null : topicMatch(index.challenges, entry, lang, next.value, records)
    let loadedCode: string | undefined
    if (loaded.meta.languages.includes(lang)) {
      const key: DraftKey = [loaded.meta.id, loaded.meta.revision, lang]
      const [draft, progress, attempts, style] = await Promise.all([getDraft(key), getProgress(key), attemptsFor(key), preferredStyle(lang)])
      if (opening !== request) return
      replay.value = !!intro && (intro.replay || !!draft || !!progress || attempts.length > 0)
      // Touch editors execute JS directly, so use the JS-compatible TS signature there.
      lessonCode.value = intro?.choice === undefined ? undefined : example(intro.language, intro.choice, usePlainEditor)
      loadedCode = lessonCode.value ?? (replay.value ? undefined : draft?.source) ?? starterFor(loaded.meta, lang, style)
      // Older builds saved the starter on any keystroke: that isn't work in progress.
      if (!replay.value && draft && draft.source.trim() !== '' && isStarter(loaded.meta, lang, draft.source)) void deleteDraft(key).then(refreshResume)
      best.value = replay.value ? null : scoredBest(progress, attempts)
      bestRun.value = best.value === null ? null : bestRunOf(progress, attempts)
      lastAttempt.value = replay.value ? null : attempts[0] ?? null
    }
    loadedDraft(loadedCode)
    load.value = { kind: 'ready', entry, pack: loaded, language: lang }
    if (loaded.meta.languages.includes(lang)) document.title = challengeTitle(entry, lang)
    clock.restart()
    if (lessonCode.value && !replay.value) void persist()
    if (runnable.value && !replay.value) {
      void setSetting('preferredLanguage', props.language)
      void rememberOpened({ id: entry.id, language: props.language as Language, title: entry.title })
      void runner().catch(() => undefined) // warm the runner while the learner reads
      void requestPersistence()
      track('challenge_open', { challenge_id: entry.id, language: props.language })
    }
  } catch (e) {
    if (opening === request) load.value = { kind: 'error', message: (e as Error).message }
  }
}

// Wait for Monaco's compiler (or the plain editor) and never auto-run an edit.
watch(() => lessonCode.value && (editorReady.value || usePlainEditor) && load.value.kind === 'ready', (ready, _, clean) => {
  if (!ready) return
  if (source.value !== lessonCode.value || state.value.kind !== 'idle') return
  demonstrating.value = true
  const timer = window.setTimeout(() => {
    if (!demonstrating.value) return
    demonstrating.value = false
    if (source.value === lessonCode.value && state.value.kind === 'idle') go()
  }, 1500)
  clean(() => {
    clearTimeout(timer)
    demonstrating.value = false
  })
}, { flush: 'post' })

// Load the language's engine while the learner reads, so the first Run tests doesn't wait for it.
// Wait for the editor and an idle moment, so it doesn't compete with the page itself.
watch(() => (load.value.kind === 'ready' && runnable.value && (editorReady.value || usePlainEditor) ? load.value : null), (ready, _, clean) => {
  if (!ready) return
  const warm = () => warmUp(ready.pack, ready.language as RunLanguage, source.value)
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(warm, { timeout: 3000 })
    clean(() => cancelIdleCallback(id))
  } else {
    const id = window.setTimeout(warm, 1000)
    clean(() => clearTimeout(id))
  }
})

watch(() => [props.id, props.language], open, { immediate: true })

onBeforeUnmount(() => {
  opening++
  stop()
  void flush().then(refreshResume)
})

async function reset() {
  if (!pack.value || !draftKey.value) return
  if (!confirm('Replace your code with the starter? Your current code will be lost.')) return
  track('code_reset', { challenge_id: pack.value.meta.id, language: language.value })
  lessonCode.value = undefined
  lesson.value = false
  await deleteDraft(draftKey.value)
  await clearActivity(draftKey.value)
  clock.restart()
  source.value = starterFor(pack.value.meta, language.value, await preferredStyle(language.value))
  await persist()
}

function chooseStyle(style: FunctionStyle) {
  if (!pack.value) return
  const next = switchStyle(source.value, pack.value.meta, language.value, style, (message) => confirm(message))
  if (next === null) return
  track('function_style', { language: language.value, style })
  if (!replay.value) void rememberStyle(language.value, style)
  if (next !== source.value) edit(next)
}

function edit(code: string) {
  if (source.value !== code) demonstrating.value = false
  if (replay.value) source.value = code
  else onChange(code)
}

function reviewTests() {
  const header = resultsBox.value?.querySelector('header')
  header?.scrollIntoView({ block: 'start' })
  header?.focus({ preventScroll: true })
}

function go() {
  const current = load.value
  if (current.kind !== 'ready' || !runnable.value || busy() || unchanged.value) return
  demonstrating.value = false
  if (resultsBox.value) resultsBox.value.scrollTop = 0
  const editor = editorRef.value
  // A first look at the untouched starter isn't an attempt: it isn't scored, and Run stays on.
  const scored = !isStarter(current.pack.meta, language.value, source.value)
  clock.tick()
  const automatic = lessonCode.value === source.value
  void run({
    pack: current.pack,
    packHash: current.entry.pack,
    language: language.value,
    source: source.value,
    compile: async () => {
      if (editor && 'compile' in editor) return editor.compile()
      return { js: source.value, diagnostics: [] }
    },
    replay: replay.value,
    effort: { activeMs: scored ? clock.take() : 0, runs: 0, automatic },
    scored,
    onRecorded: (b, scoredRun, newBest) => {
      if (current !== load.value) return
      if (scoredRun) best.value = b
      if (scoredRun && newBest) bestRun.value = newBest
      void refreshStreak()
      void refreshResume()
    },
  }).then(() => {
    if (current === load.value && automatic && !stale.value && state.value.kind === 'complete' && state.value.result.score < 100) {
      editorRef.value?.focus()
    }
  })
}

async function addUsing(ns: string) {
  expanded.value = false
  await nextTick()
  const { offset, text } = usingEdit(source.value, ns)
  editorRef.value?.insertText(offset, text)
}

/** The verdict beside Run is a shortcut to the details: on a phone they're below the editor. */
function showResults() {
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  resultsBox.value?.scrollTo({ top: 0, behavior })
  if (matchMedia('(max-width: 900px)').matches) resultsBox.value?.scrollIntoView({ block: 'start', behavior })
}

async function reveal(line: number, column: number) {
  expanded.value = false
  await nextTick()
  editorRef.value?.revealLine(line, column)
}

/** Hints and the solution tag the current solve; they never change the score. */
function help(kind: Help) {
  if (draftKey.value && runnable.value) void recordHelp(draftKey.value, kind).catch(() => undefined)
  track('help_used', { challenge_id: props.id, language: language.value, kind })
}

/** "Compare with the reference": open the solution beside the learner's own (on a phone, on the Problem tab). */
function compare() {
  expanded.value = false
  problemRef.value?.showSolution()
  pane.value = 'problem'
}

function startCoding() {
  pane.value = 'code'
  window.scrollTo(0, 0)
  void nextTick(() => editorRef.value?.focus())
}

function switchLanguage(next: Language) {
  if (next === language.value) return
  track('language_switch', { challenge_id: props.id, from: language.value, to: next })
  void router.push(`/solve/${props.id}/${next}`)
}
</script>

<template>
  <p v-if="load.kind === 'loading'" role="status">Loading challenge…</p>
  <div v-else-if="load.kind === 'missing'">
    <h1>Challenge not found</h1>
    <p>There's no challenge called <code>{{ id }}</code>. <RouterLink to="/challenges">Browse challenges</RouterLink></p>
  </div>
  <div v-else-if="load.kind === 'error'" role="alert">
    <h1>Couldn't load this challenge</h1>
    <p>{{ load.message }}</p>
    <button type="button" @click="open">Try again</button>
  </div>

  <div v-else class="workspace" :style="{ '--problem-share': problemShare }">
    <header class="ws-header">
      <RouterLink :to="catalogueLink" class="back" aria-label="Back to challenges">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
      </RouterLink>
      <ChallengeIcon :icon="load.entry.icon" :topic="load.entry.topics[0]" class="ws-icon" />
      <div class="ws-title">
        <h1>{{ load.pack.meta.title }}</h1>
        <span class="meta">
          <span class="difficulty" :data-level="load.entry.difficulty">{{ load.pack.meta.difficulty.replace('-', ' ') }}</span>
          <span v-for="topic in shownTopics(load.entry.topics, language).slice(0, 2)" :key="topic" class="topic">
            {{ topicLabel(topic) }}
          </span>
          <span v-if="best !== null" class="best" :class="{ partial: best < 100 }" :title="bestTitle(best, bestRun)" data-testid="best-score">{{ bestLabel(best, bestRun) }}</span>
          <RouterLink v-if="path" to="/challenges" class="path" data-testid="path-step">
            {{ path.path.title }}: step {{ pathStep }} of {{ path.steps.length }}
          </RouterLink>
        </span>
      </div>
      <LanguagePicker
        v-if="knownLanguage && !runnable"
        :model-value="language"
        :languages="pickerLanguages"
        label="Language"
        @update:model-value="switchLanguage"
      />
      <ReportProblem :meta="load.pack.meta" :language="language" :failing="failing" :source="source" />
      <p v-if="language === 'csharp' && banned.length" class="rules" data-testid="rules">
        <strong>Rules:</strong> you can't use
        <template v-for="(ns, i) in banned" :key="ns"><template v-if="i">, </template><code>{{ ns }}</code></template>
        in this challenge.
      </p>
    </header>

    <div class="pane-tabs" role="tablist" aria-label="Workspace panes">
      <button type="button" role="tab" :aria-selected="pane === 'problem'" data-testid="tab-problem" @click="pane = 'problem'">Problem</button>
      <button type="button" role="tab" :aria-selected="pane === 'code'" data-testid="tab-code" @click="pane = 'code'">Code</button>
    </div>

    <section ref="problemBox" class="problem" :class="{ 'pane-hidden': pane !== 'problem' }" aria-label="Problem">
      <ProblemPane
        :key="`${load.pack.meta.id}/${language}`"
        ref="problemRef"
        :pack="load.pack"
        :language="language"
        :solved="best === 100"
        :wrap-lines="wrapLines"
        :editor-ready="editorReady"
        @start-coding="startCoding"
        @hint="help('hint')"
        @reveal="help('solution')"
      />
    </section>

    <SplitHandle
      v-model="problemShare"
      class="column-handle"
      label="Resize the problem and code"
      vertical
      :min="0.36"
      :max="0.56"
      :panes="() => [problemBox, codeBox]"
      @commit="(v) => void setSetting('problemShare', v)"
    />

    <section ref="codeBox" class="code" :class="{ 'pane-hidden': pane !== 'code', expanded, lesson, passed: unchanged && state.kind === 'complete' && state.completion }" aria-label="Code">
      <template v-if="!knownLanguage || !declared.includes(language)">
        <p role="alert">This challenge isn't available in “{{ language }}”.</p>
        <p>Try <RouterLink v-for="l in pickerLanguages" :key="l" :to="`/solve/${id}/${l}`" class="lang-link">{{ LANGUAGE_NAMES[l] }}</RouterLink>.</p>
      </template>
      <template v-else-if="!runnable">
        <p role="status" data-testid="language-coming">
          {{ LANGUAGE_NAMES[language] }} support is on its way. You can read the problem now, or solve it in
          <RouterLink v-for="l in RUNNABLE.filter((r) => declared.includes(r))" :key="l" :to="`/solve/${id}/${l}`" class="lang-link">{{ LANGUAGE_NAMES[l] }}</RouterLink>.
        </p>
      </template>
      <template v-else>
        <div class="toolbar" role="toolbar" aria-label="Run controls">
          <div class="code-label">
            <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16" /></svg>
            Code
          </div>
          <LanguagePicker
            :model-value="language"
            :languages="pickerLanguages"
            label="Language"
            class="ws-lang"
            @update:model-value="switchLanguage"
          />
          <!-- On phones these sit in a bar fixed to the bottom of the screen, always in reach. -->
          <span class="run-actions">
            <button
              type="button"
              :disabled="busy() || unchanged"
              :title="unchanged && !busy() ? 'Change your code to run again' : undefined"
              class="primary"
              :class="{ demonstrating }"
              data-testid="run-tests"
              aria-keyshortcuts="Control+Enter Meta+Enter"
              :aria-describedby="unchanged && !busy() ? 'run-hint' : undefined"
              @click="go"
            >
              <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.6a1 1 0 0 1 1.5-.9l13 7.4a1 1 0 0 1 0 1.8l-13 7.4a1 1 0 0 1-1.5-.9Z" fill="currentColor" /></svg>
              Run tests <kbd aria-hidden="true">{{ shortcut('↵') }}</kbd>
            </button>
            <span v-if="demonstrating" class="run-guide" role="status">Tutorial · Step 3 of 3<br>Watch how to run tests</span>
            <button type="button" class="stop" :disabled="!busy()" data-testid="stop" @click="stop">
              <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" /></svg>
              Stop
            </button>
            <span v-if="status" class="run-status-line">
              <button
                type="button"
                class="run-status"
                :class="[`tone-${status.tone}`, { stale }]"
                :title="stale ? 'These results are for an earlier edit' : 'Show the results'"
                data-testid="run-status"
                @click="showResults"
              >
                <template v-if="stale && !busy()">Code changed<span v-if="state.kind === 'complete'" class="previous"> · Last run {{ state.result.passed }}/{{ state.result.total }}</span></template>
                <template v-else>{{ status.text }}<span v-if="progress !== null"> · {{ progress }}%</span></template>
              </button>
            </span>
          </span>
        </div>
        <p v-if="lesson && unchanged && state.kind === 'complete' && state.result.score < 100" class="retry" role="status">Look closer. Try again.</p>
        <p v-if="usePlainEditor && language !== 'sql' && language !== 'python' && language !== 'java'" class="phone-note">
          {{ language === 'typescript' ? 'Autocomplete and type checking are available on desktop.' : 'Autocomplete is available on desktop.' }}
        </p>
        <PlainEditor
          v-if="usePlainEditor"
          ref="editorRef"
          :value="source"
          :language="language"
          @change="edit"
          @run="go"
        />
        <div v-else ref="editorBox" class="editor-box" :style="{ flexGrow: split }">
          <CodeEditor
            :key="modelUri"
            ref="editorRef"
            :model-uri="modelUri"
            :wrap-lines="wrapLines"
            :language="editorLanguage"
            :value="source"
            :declarations="declarationsFor(load.pack.meta)"
            :banned-namespaces="banned"
            :csharp-harness="language === 'csharp' ? csharpHarness(load.pack.meta) : undefined"
            :csharp-ef-core="csharpNeedsEfCore(load.pack.meta)"
            class="editor"
            @ready="editorReady = true"
            @change="edit"
            @run="go"
          />
        </div>
        <!-- Below the editor: tools that change the code, and the save status, on one row whose height the buttons set, so the status never moves the code. -->
        <div class="code-footer">
          <button v-if="!replay" type="button" class="reset" :disabled="busy()" @click="reset">
            <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v6h6M4 10a8 8 0 1 1 1 7" /></svg>
            Reset
          </button>
          <FunctionStyleToggle
            v-if="load.pack.meta.entry.kind !== 'class'"
            :source="source" :language="language" :entry="load.pack.meta.entry.name" :disabled="busy()" @choose="chooseStyle" />
          <NamespaceMenu v-if="language === 'csharp'" :source="source" :banned="banned" @add="addUsing" />
          <button
            v-if="!usePlainEditor"
            class="wrap"
            type="button"
            aria-label="Wrap lines"
            title="Wrap lines in the editor and reference"
            :aria-pressed="wrapLines"
            @click="toggleWrap"
          >
            <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h14a3 3 0 0 1 0 6h-5m3-3-3 3 3 3M3 18h4" /></svg>
            <span>Wrap lines</span>
          </button>
          <p class="save" :class="{ 'status-bad': saveState === 'error' || saveState === 'memory' }" data-testid="save-state">
            <svg v-if="saveState === 'saved'" class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
            {{ replay ? "Practice only · Changes won’t be saved" : saveText }}
          </p>
        </div>
        <SplitHandle
          v-if="!usePlainEditor"
          v-model="split"
          label="Resize the editor and results"
          :panes="() => [editorBox, resultsBox]"
          class="split"
          @commit="(v) => void setSetting('editorSplit', v)"
        />
        <div ref="resultsBox" aria-live="polite" class="results-wrap" :style="{ flexGrow: usePlainEditor || expanded ? undefined : 1 - split }">
          <ResultsPanel
            :state="state"
            :test-count="load.pack.cases.length"
            :elapsed="elapsed"
            :progress="progress"
            :unchanged="unchanged && !busy()"
            :parameters="entryParameters(load.pack.meta)"
            :query="load.pack.meta.entry.kind === 'query' ? load.pack.meta.entry : undefined"
            :class-entry="load.pack.meta.entry.kind === 'class' ? load.pack.meta.entry : undefined"
            :python="language === 'python'"
            :csharp="language === 'csharp'"
            :stale="stale"
            :source="source"
            :banned="banned"
            :examples="exampleIds"
            :last-run="lastRun"
            @reveal="reveal"
            @add-using="addUsing"
          >
            <template v-if="!usePlainEditor" #tools>
              <button
                type="button"
                class="expand"
                :title="expandLabel"
                :aria-label="expandLabel"
                :aria-pressed="expanded"
                @click="expanded = !expanded"
              >
                <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">
                  <path v-if="expanded" d="M3 9h6V3m6 0v6h6m0 6h-6v6M9 21v-6H3" />
                  <path v-else d="M9 3H3v6M21 9V3h-6m0 18h6v-6M3 15v6h6" />
                </svg>
              </button>
            </template>
            <template v-if="best === 100" #resume>
              <NextActions
                :language="language"
                :language-name="LANGUAGE_NAMES[language]"
                :next="next"
                :alternative="alternative"
                :related="related"
                :path="path ? { title: path.path.title, next: pathNext } : null"
                :challenge-id="load.pack.meta.id"
                :other-languages="load.pack.meta.languages.filter((l) => l !== language)"
                @compare="compare"
              />
            </template>
            <template #solved>
              <CompletionPanel
                v-if="state.kind === 'complete' && state.completion"
                :completion="state.completion"
                :title="load.entry.title"
                :milestone="milestone"
                :untimed="replay || resultSource === lessonCode"
                :celebrate="!stale"
                :language="language"
                :language-name="LANGUAGE_NAMES[language]"
                :next="next"
                :alternative="alternative"
                :related="related"
                :path="path ? { title: path.path.title, next: pathNext } : null"
                :challenge-id="load.pack.meta.id"
                :other-languages="load.pack.meta.languages.filter((l) => l !== language)"
                @review="reviewTests"
                @compare="compare"
              />
            </template>
          </ResultsPanel>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.workspace {
  --panel-pad: clamp(1rem, 1.35vw, 1.75rem);
  --toolbar-height: 3.7rem;
  display: grid;
  grid-template-columns: calc((100% - var(--workspace-padding)) * var(--problem-share)) var(--workspace-padding) minmax(0, 1fr);
  grid-template-areas: 'header header header' 'problem handle code';
  grid-template-rows: auto minmax(0, 1fr);
  height: calc(100dvh - var(--nav-height) - 1rem);
  min-height: 35rem;
}
.column-handle {
  grid-area: handle;
}
.ws-header {
  grid-area: header;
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
.ws-header h1 {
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
@media (min-width: 901px) and (max-height: 820px) {
  .ws-header {
    padding-block: 0.65rem;
  }
  .workspace {
    --toolbar-height: 3.15rem;
    --panel-pad: 1rem;
    height: calc(100dvh - var(--nav-height) - 0.6rem);
  }
  .workspace .toolbar, .workspace .code-footer {
    padding-block: 0.35rem;
  }
}
.pane-tabs {
  display: none;
}
.problem,
.results-wrap,
.toolbar,
.editor-box,
.code-footer {
  background: var(--surface);
  border: 1px solid var(--border);
  min-width: 0;
}
.problem, .results-wrap {
  border-radius: var(--radius-lg);
  overflow: auto;
  box-shadow: var(--shadow);
  scrollbar-width: thin;
  scrollbar-color: var(--border-strong) transparent;
  scroll-margin-top: calc(var(--nav-height) + 0.5rem);
}
.problem {
  container-type: inline-size;
  grid-area: problem;
}
.code {
  grid-area: code;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem 1rem;
  padding: 0.6rem 0.9rem;
  min-height: var(--toolbar-height);
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
}
.code-label {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 620;
}
.code-label .glyph {
  color: var(--accent);
}
.ws-lang {
  gap: 0.4rem;
}
.ws-lang :deep(button) {
  height: 2rem;
  padding-inline: 0.42rem 0.7rem;
  font-size: 0.85rem;
  border-radius: 7px;
  gap: 0.35rem;
}
.ws-lang :deep(.language-badge) {
  width: 1.18rem;
  height: 1.18rem;
  font-size: 0.6rem;
  border-radius: 4px;
}
.ws-lang :deep(button:only-child) {
  border-color: transparent;
  color: var(--text);
  box-shadow: none;
  background: var(--surface-2);
  cursor: default;
}
.run-actions, .primary, .stop, .reset, .save {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}
.run-actions {
  margin-left: auto;
  flex-wrap: wrap;
}
.run-status-line {
  order: -1;
}
.run-status {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.6rem;
  border: 0;
  font-weight: 600;
  font-size: 0.84rem;
  font-variant-numeric: tabular-nums;
  background: var(--surface-2);
}
.run-status:hover {
  text-decoration: underline;
}
.tone-ok {
  color: var(--ok);
  background: color-mix(in srgb, var(--ok) 8%, var(--surface));
}
.tone-bad {
  color: var(--bad);
  background: color-mix(in srgb, var(--bad) 7%, var(--surface));
}
.tone-busy {
  color: var(--accent);
  background: var(--accent-soft);
}
.stale {
  background: var(--surface-2);
  color: var(--muted);
}
.primary,
.stop {
  height: 2.35rem;
  justify-content: center;
  border-radius: 8px;
  font-weight: 620;
  white-space: nowrap;
}
.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--surface);
}
.primary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--accent) 87%, var(--text));
  border-color: transparent;
}
.primary .glyph, .stop .glyph {
  width: 1rem;
}
.stop:disabled {
  display: none;
}
.stop:not(:disabled) {
  color: var(--bad);
}
kbd {
  font: 500 0.75rem var(--font);
  opacity: 0.85;
  margin-left: 0.4rem;
}
button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.editor-box {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-height: 6rem;
  border-block: none;
}
.code .editor {
  flex: 1;
  min-height: 0;
}
.code-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
  padding: 0.55rem 0.9rem;
  border-radius: 0 0 var(--radius-lg) var(--radius-lg);
}
.reset {
  border-color: transparent;
  padding: 0.32rem 0.5rem;
  font-size: 0.87rem;
  color: var(--muted);
}
.reset:hover:not(:disabled) {
  color: var(--text);
  border-color: var(--border);
}
.wrap {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.85rem;
  padding: 0.32rem 0.48rem;
  color: var(--muted);
}
.wrap[aria-pressed='true'] {
  color: var(--accent);
  background: var(--accent-soft);
  border-color: var(--accent-bright);
}
.save {
  justify-content: flex-end;
  margin: 0 0 0 auto;
  color: var(--muted);
  font-size: 0.83rem;
  min-height: 1.5em;
  min-width: 9.5rem;
}
.save .glyph {
  color: var(--accent);
}
.save.status-bad {
  color: var(--bad);
}
.split {
  height: 1rem;
}
.results-wrap {
  flex: 1 1 0;
  min-height: 6rem;
}
.phone-note {
  margin: 0;
  color: var(--muted);
  padding: 0.5rem 0.85rem;
  font-size: 0.84rem;
  border-inline: 1px solid var(--border);
  background: var(--surface-2);
}
.lang-link + .lang-link::before {
  content: ' · ';
}
@media (min-width: 901px) {
  .expanded :is(.editor-box, .code-footer, .split) {
    display: none;
  }
  .expanded .toolbar {
    border-bottom: 0;
  }
  .expanded .results-wrap {
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }
  .expand {
    display: grid;
    place-items: center;
    padding: 0.35rem;
    color: var(--muted);
    border-color: transparent;
    border-radius: 6px;
  }
  .expand:hover {
    color: var(--accent);
    background: var(--accent-soft);
  }
  .toolbar, .run-actions {
    flex-wrap: nowrap;
  }
  .run-status {
    white-space: nowrap;
  }
  .code {
    container-type: inline-size;
  }
  @container (max-width: 58rem) {
    .ws-lang :deep(button:not(:only-child) > span:last-child) {
      position: absolute;
      clip-path: inset(50%);
    }
    .ws-lang :deep(button:not(:only-child)) {
      padding: 0 0.37rem;
    }
    .ws-lang :deep(.language-badge) {
      width: 1.35rem;
      height: 1.35rem;
    }
  }
  @container (max-width: 45rem) {
    .wrap span, .previous {
      display: none;
    }
  }
  @container (max-width: 44rem) {
    .code-label, kbd {
      display: none;
    }
    .run-actions .primary:disabled:has(+ .stop:enabled) {
      display: none;
    }
    .toolbar, .code-footer {
      gap: 0.4rem;
      padding-inline: 0.6rem;
    }
    .run-status {
      font-size: 0.78rem;
    }
  }
  @container (max-width: 33rem) {
    .toolbar, .run-actions, .ws-lang {
      gap: 0.3rem;
    }
    .toolbar {
      padding-inline: 0.4rem;
    }
    .ws-lang :deep(button:not(:only-child)) {
      padding-inline: 0.18rem;
    }
    .run-actions .primary, .run-status, .run-actions .stop {
      padding-inline: 0.35rem;
      font-size: 0.78rem;
    }
    .run-actions .glyph, .save .glyph {
      display: none;
    }
  }
}
@media (max-width: 900px) {
  .column-handle {
    display: none;
  }
  .workspace {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'header' 'tabs' 'problem' 'code';
    grid-template-rows: auto;
    height: auto;
    min-height: 0;
    padding-bottom: 8.5rem;
  }
  .ws-header {
    gap: 0.7rem;
    padding: 1rem 0;
  }
  .ws-title {
    flex: 1;
  }
  .ws-icon {
    display: none;
  }
  .ws-header h1 {
    font-size: 1.25rem;
  }
  .meta {
    font-size: 0.77rem;
    gap: 0.35rem;
  }
  .pane-tabs {
    grid-area: tabs;
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 3px;
    border-radius: 12px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    margin-bottom: 0.75rem;
  }
  .pane-tabs button {
    border-color: transparent;
    border-radius: 9px;
    background: none;
    color: var(--muted);
  }
  .pane-tabs [aria-selected='true'] {
    background: var(--surface);
    color: var(--accent);
    font-weight: 600;
    box-shadow: var(--shadow);
  }
  .pane-hidden {
    display: none;
  }
  .run-actions {
    position: fixed;
    inset: auto 0 0;
    z-index: 6;
    display: grid;
    grid-template-columns: 1fr auto;
    padding: 0.6rem 0.75rem calc(0.6rem + env(safe-area-inset-bottom));
    background: var(--surface);
    border-top: 1px solid var(--border);
  }
  .run-actions :is(.primary, .stop) {
    height: 2.75rem;
  }
  /* Keep both touch targets in place as a run starts and finishes. */
  .run-actions .stop:disabled {
    display: flex;
  }
  .run-actions kbd, .code-label, .split, .expand, .wrap span {
    display: none;
  }
  .run-status-line {
    grid-column: 1 / -1;
    grid-row: 1;
    justify-self: center;
  }
  .editor-box {
    flex: none;
    height: 24rem;
  }
  .results-wrap {
    flex: none;
    margin-top: 0.85rem;
  }
  .code-footer {
    padding: 0.6rem;
  }
  .save {
    width: 100%;
  }
  .ws-lang :deep(button) {
    height: 2.25rem;
    padding: 0 0.42rem;
  }
}
@media (max-width: 26rem) {
  .ws-lang :deep(.language-badge) {
    display: none;
  }
}

@media (min-width: 901px) {
  .run-actions:has(.run-guide) { position: relative; z-index: 5; }
}
.demonstrating { position: relative; }
.run-guide {
  position: absolute; right: 0; top: calc(100% + 14px); width: max-content;
  background: var(--text); color: var(--surface); border-radius: 10px;
  padding: .6rem .9rem; font-size: .88rem; line-height: 1.5; pointer-events: none;
}
.run-guide::before {
  content: ''; position: absolute; top: -5px; right: 40px;
  width: 10px; height: 10px; transform: rotate(45deg); background: inherit;
}
@media (max-width: 900px) {
  .run-guide { top: auto; bottom: calc(100% + 6px); left: 12px; }
  .run-guide::before { top: auto; bottom: -5px; left: 65px; }
}
.best.partial { color: var(--partial); }
.retry { margin: 0; padding: .7rem 1rem; background: var(--surface-2); color: var(--partial); font-weight: 600; }
@media (prefers-reduced-motion: no-preference) {
  .lesson :is(.editor-box, .plain-editor) { animation: highlight .65s; }
  .demonstrating { animation: press 1.5s ease-out; }
  .demonstrating::after {
    content: ''; position: absolute; left: 65%; top: 60%; width: 18px; height: 18px;
    background: white; border: 2px solid var(--accent); border-radius: 50%;
    pointer-events: none; animation: tap 1.5s both;
  }
  @keyframes press {
    35%, 86% { box-shadow: 0 0 0 6px var(--accent-soft), 0 0 0 8px var(--accent); }
    76% { transform: scale(.96); }
  }
  @keyframes tap {
    0%, 40% { opacity: 0; transform: translateY(16px); }
    68% { opacity: 1; transform: none; }
    76% { opacity: 1; transform: scale(.7); }
    100% { opacity: 0; transform: scale(2); }
  }
  .lesson .retry { animation: highlight .8s; }
  @keyframes highlight { 45% { outline: 3px solid var(--accent-bright); outline-offset: -3px; } }
}
@media (max-width: 900px) {
  .code.passed .run-actions { display: none; }
  .code.passed .editor-box { height: 9rem; min-height: 0; }
  .code.passed :deep(textarea) { min-height: 9rem; }
}
</style>
