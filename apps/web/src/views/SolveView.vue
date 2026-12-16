<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { LANGUAGES, csharpHarness, csharpNeedsEfCore, entryParameters, declarationsFor, isStarter, starterFor, usingEdit, type FunctionStyle, type Language } from '@practice/judge'
import { findEntry, loadIndex, loadPack, nextChallenge, type ChallengePack, type IndexEntry } from '../content/catalogue.ts'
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
import { useRun } from '../workspace/useRun.ts'
import { activeClock } from '../workspace/activity.ts'
import { useDraft, type DraftKey } from '../workspace/useDraft.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import { refreshResume, rememberOpened } from '../shell/lastOpened.ts'
import { scoredBest } from '../workspace/yourWork.ts'
import { catalogueLink } from '../shell/catalogueLink.ts'
import { preferredStyle, rememberStyle, switchStyle } from '../workspace/functionStyle.ts'
import { firstFailing } from '../workspace/report.ts'
import { runStatus } from '../workspace/runStatus.ts'
import { runner } from '../runner/session.ts'
import { track } from '../analytics.ts'

const props = defineProps<{ id: string; language: string }>()
const router = useRouter()

/** Languages that can run today. */
const RUNNABLE: Language[] = ['csharp', 'javascript', 'typescript']
const EXTENSIONS: Record<Language, string> = { csharp: 'cs', javascript: 'js', typescript: 'ts' }

type Load =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; entry: IndexEntry; pack: ChallengePack }
const load = shallowRef<Load>({ kind: 'loading' })
/** Best score of a run that reached the tests: compile errors don't count (docs/decisions/2026-12-16-resume-state.md). */
const best = ref<number | null>(null)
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
/** Wide screens: the editor's share of the height it splits with Results (docs/decisions/2026-12-16-results-beside-the-code.md). */
const split = ref(0.5)
const editorBox = ref<HTMLElement | null>(null)
const resultsBox = ref<HTMLElement | null>(null)
void getSetting<number>('editorSplit').then((v) => {
  if (typeof v === 'number' && v >= 0.15 && v <= 0.85) split.value = v
}).catch(() => undefined)
/** The guided path this challenge is a step of, in this language, as it stood when it opened. */
const path = shallowRef<PathProgress | null>(null)
const pathStep = computed(() => (path.value ? path.value.steps.findIndex((s) => s.entry.id === props.id) + 1 : 0))
/** Once this step is solved: the path's first other step still to do, or null when it was the last. */
const pathNext = computed(() => path.value?.steps.find((s) => !s.solved && s.entry.id !== props.id)?.entry ?? null)

// Monaco doesn't support mobile browsers: phones get a plain editor.
const usePlainEditor = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches

const language = computed(() => props.language as Language)
const editorLanguage = computed(() => (knownLanguage.value ? language.value : 'javascript'))
const knownLanguage = computed(() => (LANGUAGES as readonly string[]).includes(props.language))
const pack = computed(() => (load.value.kind === 'ready' ? load.value.pack : null))
const declared = computed(() => pack.value?.meta.languages ?? [])
const runnable = computed(
  () => knownLanguage.value && declared.value.includes(language.value) && RUNNABLE.includes(language.value),
)
const banned = computed(() => pack.value?.meta.bannedNamespaces ?? [])
const draftKey = computed<DraftKey | null>(() => (pack.value ? [pack.value.meta.id, pack.value.meta.revision, language.value] : null))
/** The untouched starter isn't saved as a draft, so Progress lists only real work. An emptied editor is kept. */
const untouched = (code: string) => pack.value !== null && code.trim() !== '' && isStarter(pack.value.meta, language.value, code)
const { source, saveState, saveText, persist, onChange, flush, loaded: loadedDraft } = useDraft(draftKey, clock, untouched)
/** The case a problem report names: the first one that didn't pass in the visible results. */
const failing = computed(() => (state.value.kind === 'complete' ? firstFailing(state.value.result.cases) : null))
const stale = computed(() => resultSource.value !== null && resultSource.value !== source.value)
const status = computed(() => runStatus(state.value))
const exampleIds = computed(() => pack.value?.cases.filter((c) => c.group === 'example').map((c) => c.id) ?? [])
/** This exact code has already been tested and saved: running it again would only repeat the attempt. */
const unchanged = computed(() => savedSource.value === source.value)
/** Before this visit's first run, Results summarise the last saved one. */
const lastRun = computed(() => (lastAttempt.value ? { attempt: lastAttempt.value, best: best.value, changed: lastAttempt.value.source !== source.value } : null))
const modelUri = computed(() =>
  pack.value ? `file:///${pack.value.meta.id}/r${pack.value.meta.revision}/solution.${EXTENSIONS[language.value] ?? 'js'}` : '',
)

async function open() {
  await flush() // e.g. Next challenge straight after typing
  void refreshResume()
  clear()
  lastAttempt.value = null
  load.value = { kind: 'loading' }
  try {
    const entry = await findEntry(props.id)
    if (!entry) return void (load.value = { kind: 'missing' })
    const [loaded, index] = await Promise.all([loadPack(entry), loadIndex()])
    next.value = nextChallenge(index.challenges, entry.id, props.language as Language)
    const onPath = pathFor(index.paths, entry.id, props.language)
    path.value = onPath ? pathProgress(onPath, index.challenges, await allProgress()) : null
    let loadedCode: string | undefined
    if (runnable.value || (LANGUAGES as readonly string[]).includes(props.language)) {
      const key: [string, number, Language] = [loaded.meta.id, loaded.meta.revision, props.language as Language]
      const lang = props.language as Language
      const [draft, progress, attempts, style] = await Promise.all([getDraft(key), getProgress(key), attemptsFor(key), preferredStyle(lang)])
      loadedCode = draft?.source ?? starterFor(loaded.meta, lang, style)
      // Older builds saved the starter on any keystroke: that isn't work in progress.
      if (draft && draft.source.trim() !== '' && isStarter(loaded.meta, lang, draft.source)) void deleteDraft(key).then(refreshResume)
      best.value = scoredBest(progress, attempts)
      lastAttempt.value = attempts[0] ?? null
    }
    loadedDraft(loadedCode)
    load.value = { kind: 'ready', entry, pack: loaded }
    clock.restart()
    if (runnable.value) {
      void setSetting('preferredLanguage', props.language)
      void rememberOpened({ id: entry.id, language: props.language as Language, title: entry.title })
      void runner().catch(() => undefined) // warm the runner while the learner reads
      void requestPersistence()
      track('challenge_open', { challenge_id: entry.id, language: props.language })
    }
  } catch (e) {
    load.value = { kind: 'error', message: (e as Error).message }
  }
}

watch(() => [props.id, props.language], open, { immediate: true })

onBeforeUnmount(() => {
  stop()
  void flush().then(refreshResume)
})

async function reset() {
  if (!pack.value || !draftKey.value) return
  if (!confirm('Replace your code with the starter? Your current code will be lost.')) return
  track('code_reset', { challenge_id: pack.value.meta.id, language: language.value })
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
  void rememberStyle(language.value, style)
  if (next !== source.value) onChange(next)
}

function go() {
  const current = load.value
  if (current.kind !== 'ready' || !runnable.value || busy() || unchanged.value) return
  const editor = editorRef.value
  // A first look at the untouched starter isn't an attempt: it isn't scored, and Run stays on.
  const scored = !isStarter(current.pack.meta, language.value, source.value)
  clock.tick()
  void run({
    pack: current.pack,
    packHash: current.entry.pack,
    language: language.value,
    source: source.value,
    compile: async () => {
      if (editor && 'compile' in editor) return editor.compile()
      return { js: source.value, diagnostics: [] } // plain editor: JS runs as typed; TS needs the desktop editor (C# never gets here)
    },
    effort: { activeMs: scored ? clock.take() : 0, runs: 0 },
    scored,
    onRecorded: (b, scoredRun) => {
      if (scoredRun) best.value = b
      void refreshStreak()
      void refreshResume()
    },
  })
}

function addUsing(ns: string) {
  const { offset, text } = usingEdit(source.value, ns)
  editorRef.value?.insertText(offset, text)
}

/** The verdict beside Run is a shortcut to the details: on a phone they're below the editor. */
function showResults() {
  resultsBox.value?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

function reveal(line: number, column: number) {
  editorRef.value?.revealLine(line, column)
}

/** Hints and the solution tag the current solve; they never change the score. */
function help(kind: Help) {
  if (draftKey.value && runnable.value) void recordHelp(draftKey.value, kind).catch(() => undefined)
  track('help_used', { challenge_id: props.id, language: language.value, kind })
}

/** "Compare with the reference": open the solution beside the learner's own (on a phone, on the Problem tab). */
function compare() {
  problemRef.value?.showSolution()
  pane.value = 'problem'
}

function switchLanguage(next: Language) {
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

  <div v-else class="workspace" :class="{ query: load.pack.meta.entry.kind === 'query' }">
    <header class="ws-header">
      <RouterLink :to="catalogueLink" class="back" aria-label="Back to challenges">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
      </RouterLink>
      <ChallengeIcon :icon="load.entry.icon" :topic="load.entry.topics[0]" class="ws-icon" />
      <div class="ws-title">
        <h1>{{ load.pack.meta.title }}</h1>
        <span class="meta">
          <span class="difficulty">{{ load.pack.meta.difficulty.replace('-', ' ') }}</span>
          <span v-if="best !== null" class="best" data-testid="best-score">Best: {{ best }}</span>
          <RouterLink v-if="path" to="/challenges" class="path" data-testid="path-step">
            {{ path.path.title }}: step {{ pathStep }} of {{ path.steps.length }}
          </RouterLink>
        </span>
      </div>
      <LanguagePicker
        v-if="knownLanguage"
        :model-value="language"
        :languages="load.pack.meta.languages"
        label="Language"
        class="ws-lang"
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

    <section class="problem" :class="{ 'pane-hidden': pane !== 'problem' }" aria-label="Problem">
      <ProblemPane
        :key="`${load.pack.meta.id}/${language}`"
        ref="problemRef"
        :pack="load.pack"
        :language="language"
        :solved="best === 100"
        @start-coding="pane = 'code'"
        @hint="help('hint')"
        @reveal="help('solution')"
      />
    </section>

    <section class="code" :class="{ 'pane-hidden': pane !== 'code' }" aria-label="Code">
      <template v-if="!knownLanguage || !declared.includes(language)">
        <p role="alert">This challenge isn't available in “{{ language }}”.</p>
        <p>Try <RouterLink v-for="l in declared" :key="l" :to="`/solve/${id}/${l}`" class="lang-link">{{ LANGUAGE_NAMES[l] }}</RouterLink>.</p>
      </template>
      <template v-else-if="!runnable">
        <p role="status" data-testid="language-coming">
          {{ LANGUAGE_NAMES[language] }} support is on its way. You can read the problem now, or solve it in
          <RouterLink v-for="l in RUNNABLE.filter((r) => declared.includes(r))" :key="l" :to="`/solve/${id}/${l}`" class="lang-link">{{ LANGUAGE_NAMES[l] }}</RouterLink>.
        </p>
      </template>
      <template v-else>
        <div class="toolbar" role="toolbar" aria-label="Run controls">
          <!-- On phones these sit in a bar fixed to the bottom of the screen, always in reach. -->
          <span class="run-actions">
            <button
              type="button"
              :disabled="busy() || unchanged"
              class="primary"
              data-testid="run-tests"
              aria-keyshortcuts="Control+Enter Meta+Enter"
              :aria-describedby="unchanged && !busy() ? 'run-hint' : undefined"
              @click="go"
            >
              Run tests <kbd aria-hidden="true">{{ shortcut('↵') }}</kbd>
            </button>
            <button type="button" :disabled="!busy()" data-testid="stop" @click="stop">Stop</button>
            <span v-if="status || (unchanged && !busy())" class="run-status-line">
              <button
                v-if="status"
                type="button"
                class="run-status"
                :class="[`tone-${status.tone}`, { stale }]"
                :title="stale ? 'These results are for an earlier edit' : 'Show the results'"
                data-testid="run-status"
                @click="showResults"
              >{{ status.text }}</button>
              <span v-if="unchanged && !busy()" id="run-hint" class="run-hint" data-testid="run-hint">Change your code to run again</span>
            </span>
          </span>
        </div>
        <p v-if="usePlainEditor" class="muted">
          Phone editor: no autocomplete. {{ language === 'typescript' ? 'TypeScript type checks need a desktop browser.' : '' }}
        </p>
        <PlainEditor
          v-if="usePlainEditor"
          ref="editorRef"
          :value="source"
          :language="language"
          @change="onChange"
          @run="go"
        />
        <div v-else ref="editorBox" class="editor-box" :style="{ flexGrow: split }">
          <CodeEditor
            :key="modelUri"
            ref="editorRef"
            :model-uri="modelUri"
            :language="editorLanguage"
            :value="source"
            :declarations="declarationsFor(load.pack.meta)"
            :banned-namespaces="banned"
            :csharp-harness="language === 'csharp' ? csharpHarness(load.pack.meta) : undefined"
            :csharp-ef-core="csharpNeedsEfCore(load.pack.meta)"
            class="editor"
            @change="onChange"
            @run="go"
          />
        </div>
        <!-- Below the editor: tools that change the code, and the save status, on one row whose height the buttons set, so the status never moves the code. -->
        <div class="code-footer">
          <button type="button" :disabled="busy()" @click="reset">Reset</button>
          <FunctionStyleToggle
            v-if="load.pack.meta.entry.kind !== 'class'"
            :source="source" :language="language" :entry="load.pack.meta.entry.name" :disabled="busy()" @choose="chooseStyle" />
          <NamespaceMenu v-if="language === 'csharp'" :source="source" :banned="banned" @add="addUsing" />
          <p class="save" :class="{ 'status-bad': saveState === 'error' || saveState === 'memory' }" data-testid="save-state">{{ saveText }}</p>
        </div>
        <SplitHandle
          v-if="!usePlainEditor"
          v-model="split"
          label="Resize the editor and results"
          :panes="() => [editorBox, resultsBox]"
          class="split"
          @commit="(v) => void setSetting('editorSplit', v)"
        />
        <div ref="resultsBox" aria-live="polite" class="results-wrap" :style="{ flexGrow: usePlainEditor ? undefined : 1 - split }">
          <ResultsPanel
            :state="state"
            :parameters="entryParameters(load.pack.meta)"
            :query="load.pack.meta.entry.kind === 'query' ? load.pack.meta.entry : undefined"
            :class-entry="load.pack.meta.entry.kind === 'class' ? load.pack.meta.entry : undefined"
            :csharp="language === 'csharp'"
            :stale="stale"
            :source="source"
            :banned="banned"
            :examples="exampleIds"
            :last-run="lastRun"
            @reveal="reveal"
            @add-using="addUsing"
          >
            <template v-if="best === 100" #resume>
              <NextActions
                :language="language"
                :language-name="LANGUAGE_NAMES[language]"
                :next="next"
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
                :language="language"
                :language-name="LANGUAGE_NAMES[language]"
                :next="next"
                :path="path ? { title: path.path.title, next: pathNext } : null"
                :challenge-id="load.pack.meta.id"
                :other-languages="load.pack.meta.languages.filter((l) => l !== language)"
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
  display: grid;
  /* The problem keeps its share up to a readable line length; on big screens the code takes the rest. */
  grid-template-columns: minmax(0, min(40rem, 36%)) minmax(0, 1fr);
  grid-template-areas: 'header header' 'problem code';
  gap: var(--space);
}
.pane-tabs {
  display: none;
}
.run-actions {
  display: contents;
}
@media (max-width: 900px) {
  .workspace {
    grid-template-columns: 1fr;
    grid-template-areas: 'header' 'tabs' 'problem' 'code';
  }
  .pane-tabs {
    grid-area: tabs;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px;
    padding: 3px;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--surface-2);
  }
  .pane-tabs button {
    border: 0;
    border-radius: 9px;
    background: none;
    color: var(--muted);
  }
  .pane-tabs [aria-selected='true'] {
    background: var(--surface);
    color: var(--text);
    font-weight: 600;
    box-shadow: 0 1px 3px rgba(20, 20, 40, 0.12);
  }
  .workspace .pane-hidden {
    display: none;
  }
  /* Run tests and Stop: fixed to the bottom on a solid bar, so they never scroll away. */
  .workspace {
    padding-bottom: 6rem;
  }
  .run-actions {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 6;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.5rem;
    padding: 0.6rem 0.75rem calc(0.6rem + env(safe-area-inset-bottom));
    background: var(--bg);
    border-top: 1px solid var(--border);
  }
  .run-actions button {
    height: 2.75rem;
  }
  .run-actions kbd {
    display: none;
  }
  .run-actions .run-status {
    height: auto;
  }
  .run-status-line {
    grid-column: 1 / -1;
    grid-row: 1;
    justify-content: center;
  }
}
.run-hint {
  color: var(--muted);
  font-size: 0.85rem;
}
.ws-header {
  grid-area: header;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1rem;
  padding-top: 0.25rem;
}
.back {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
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
.ws-title {
  display: flex;
  flex-direction: column;
}
.ws-header h1 {
  margin: 0;
  font-size: 1.45rem;
  line-height: 1.15;
  letter-spacing: -0.03em;
  font-weight: 650;
}
.meta {
  display: flex;
  gap: 0.75rem;
  color: var(--muted);
  font-size: 0.82rem;
}
.difficulty {
  text-transform: capitalize;
}
.best {
  color: var(--accent);
  font-weight: 600;
}
.path {
  color: var(--muted);
  text-decoration: none;
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 0 0.55rem;
}
.path:hover {
  color: var(--text);
  border-color: var(--border-strong);
}
/* The language sits next to the title, where people look first. */
.ws-lang :deep(button) {
  height: 2.1rem;
  font-size: 0.85rem;
}
.rules {
  flex-basis: 100%;
  margin: 0;
  padding: 0.4rem 0.75rem;
  border-left: 3px solid var(--accent-bright);
  border-radius: 0 var(--radius) var(--radius) 0;
  background: var(--surface);
}
kbd {
  margin-left: 0.35rem;
  font: 500 0.75rem var(--font);
  opacity: 0.7;
}
.problem {
  grid-area: problem;
  min-width: 0;
}
/* Wide screens: the problem scrolls on its own beside the code, so long statements and diagrams never move the editor. */
@media (min-width: 901px) {
  .problem {
    position: sticky;
    top: 4.5rem;
    align-self: start;
    max-height: calc(100vh - 5.5rem);
    overflow: auto;
    padding-right: 0.5rem;
  }
  /* Query labs need room for the schema diagram. */
  .workspace.query {
    grid-template-columns: minmax(0, min(56rem, 50%)) minmax(0, 1fr);
  }
}
.code {
  grid-area: code;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.editor-box {
  display: flex;
  flex-direction: column;
  height: 26rem;
}
.code .editor {
  flex: 1;
  min-height: 0;
}
/*
 * Wide screens: the code column fills the window beside the problem, and Results
 * share its height with the editor across a divider, so a run's outcome is always
 * in view next to the code (docs/decisions/2026-12-16-results-beside-the-code.md).
 */
@media (min-width: 901px) {
  .code {
    position: sticky;
    top: 4.5rem;
    align-self: start;
    /* The window below the header row, so Results end on screen without scrolling the page. */
    height: calc(100vh - 9.5rem);
    min-height: 28rem;
  }
  .editor-box {
    height: auto;
    flex: 0.6 1 0;
    min-height: 6rem;
  }
  .results-wrap {
    flex: 0.4 1 0;
    min-height: 5rem;
    overflow: auto;
    padding-right: 0.25rem;
  }
}
@media (max-width: 900px) {
  .split {
    display: none;
  }
}
.run-status-line {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.run-status {
  height: auto;
  padding: 0.2rem 0.65rem;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  background: var(--surface);
  white-space: nowrap;
}
.run-status.tone-ok {
  color: var(--ok);
  border-color: color-mix(in srgb, var(--ok) 40%, var(--border));
}
.run-status.tone-bad {
  color: var(--bad);
  border-color: color-mix(in srgb, var(--bad) 40%, var(--border));
}
.run-status.tone-busy,
.run-status.tone-plain {
  color: var(--muted);
}
.run-status.stale {
  opacity: 0.6;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  position: sticky;
  top: 0;
  background: var(--bg);
  z-index: 2;
  padding: 0.25rem 0;
}
.primary {
  background: var(--accent);
  color: var(--bg);
  border-color: var(--accent);
}
button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.code-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
.save {
  margin: 0 0 0 auto;
  min-height: 1.5em;
  line-height: 1.5;
  text-align: right;
  color: var(--muted);
  font-size: 0.85rem;
}
.muted {
  color: var(--muted);
}
.lang-link + .lang-link::before {
  content: ' · ';
}
</style>
