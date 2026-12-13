<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { LANGUAGES, csharpHarness, declarationsFor, starterFor, usingEdit, type FunctionStyle, type Language } from '@practice/judge'
import { findEntry, loadIndex, loadPack, nextChallenge, type ChallengePack, type IndexEntry } from '../content/catalogue.ts'
import MarkdownBlock from '../components/MarkdownBlock.vue'
import NamespaceMenu from '../components/NamespaceMenu.vue'
import ResultsPanel from '../components/ResultsPanel.vue'
import CompletionPanel from '../components/CompletionPanel.vue'
import FunctionStyleToggle from '../components/FunctionStyleToggle.vue'
import CodeEditor from '../editor/CodeEditor.vue'
import PlainEditor from '../editor/PlainEditor.vue'
import { clearActivity, deleteDraft, getDraft, getProgress, recordEffort, requestPersistence, saveDraft, setSetting, storageAvailable } from '../storage/db.ts'
import { useRun, type RunMode } from '../workspace/useRun.ts'
import { activeClock } from '../workspace/activity.ts'
import { preferredStyle, rememberStyle, switchStyle } from '../workspace/functionStyle.ts'
import { runner } from '../runner/session.ts'

const props = defineProps<{ id: string; language: string }>()
const router = useRouter()

const LANGUAGE_NAMES: Record<Language, string> = { csharp: 'C#', javascript: 'JavaScript', typescript: 'TypeScript' }
/** Languages that can run today. */
const RUNNABLE: Language[] = ['csharp', 'javascript', 'typescript']
const EXTENSIONS: Record<Language, string> = { csharp: 'cs', javascript: 'js', typescript: 'ts' }

type Load =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; entry: IndexEntry; pack: ChallengePack }
const load = shallowRef<Load>({ kind: 'loading' })
const source = ref('')
const saveState = ref<'saved' | 'saving' | 'error' | 'memory'>('saved')
const best = ref<number | null>(null)
const hintsShown = ref(0)
/** Narrow screens show one pane at a time. */
const pane = ref<'problem' | 'code'>('problem')
const editorRef = ref<InstanceType<typeof CodeEditor> | InstanceType<typeof PlainEditor> | null>(null)
const { state, resultSource, run, stop, clear, busy } = useRun()
/** Active solve time (docs/decisions.md: completion stats). */
const clock = activeClock()
const next = shallowRef<IndexEntry | null>(null)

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
const examples = computed(() => pack.value?.cases.filter((c) => c.group === 'example') ?? [])
/** The page already has the title as its h1; drop a duplicate leading "# Title" from the statement. */
const statement = computed(() => (pack.value ? pack.value.problem.replace(/^#\s+.*\n+/, '') : ''))
const stale = computed(() => resultSource.value !== null && resultSource.value !== source.value)
const draftKey = computed(() =>
  pack.value ? ([pack.value.meta.id, pack.value.meta.revision, language.value] as [string, number, Language]) : null,
)
const modelUri = computed(() =>
  pack.value ? `file:///${pack.value.meta.id}/r${pack.value.meta.revision}/solution.${EXTENSIONS[language.value] ?? 'js'}` : '',
)

async function open() {
  if (saveState.value === 'saving') await persist() // e.g. Next challenge straight after typing
  clear()
  load.value = { kind: 'loading' }
  try {
    const entry = await findEntry(props.id)
    if (!entry) return void (load.value = { kind: 'missing' })
    const [loaded, index] = await Promise.all([loadPack(entry), loadIndex()])
    next.value = nextChallenge(index.challenges, entry.id, props.language as Language)
    hintsShown.value = 0
    if (runnable.value || (LANGUAGES as readonly string[]).includes(props.language)) {
      const key: [string, number, Language] = [loaded.meta.id, loaded.meta.revision, props.language as Language]
      const lang = props.language as Language
      const [draft, progress, style] = await Promise.all([getDraft(key), getProgress(key), preferredStyle(lang)])
      source.value = draft?.source ?? starterFor(loaded.meta, lang, style)
      best.value = progress?.best ?? null
    }
    load.value = { kind: 'ready', entry, pack: loaded }
    clock.restart()
    saveState.value = storageAvailable ? 'saved' : 'memory'
    if (runnable.value) {
      void setSetting('preferredLanguage', props.language)
      void runner().catch(() => undefined) // warm the runner while the learner reads
      void requestPersistence()
    }
  } catch (e) {
    load.value = { kind: 'error', message: (e as Error).message }
  }
}

watch(() => [props.id, props.language], open, { immediate: true })

// Autosave 400 ms after typing stops, and immediately on leaving.
let saveTimer: number | undefined
async function persist() {
  clearTimeout(saveTimer)
  const key = draftKey.value
  if (!key) return
  saveState.value = 'saving'
  try {
    await saveDraft({ challengeId: key[0], revision: key[1], language: key[2], source: source.value, editedUtc: new Date().toISOString() })
    const activeMs = clock.take()
    if (activeMs) void recordEffort(key, { activeMs, runs: 0, submits: 0 }).catch(() => undefined)
    saveState.value = storageAvailable ? 'saved' : 'memory'
  } catch {
    saveState.value = 'error'
  }
}
function onChange(value: string) {
  if (value !== source.value) clock.tick()
  source.value = value
  saveState.value = 'saving'
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(persist, 400)
}
onBeforeUnmount(() => {
  if (saveState.value === 'saving') void persist()
  stop()
})

async function reset() {
  if (!pack.value || !draftKey.value) return
  if (!confirm('Replace your code with the starter? Your current code will be lost.')) return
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
  void rememberStyle(language.value, style)
  if (next !== source.value) onChange(next)
}

function go(mode: RunMode) {
  const current = load.value
  if (current.kind !== 'ready' || !runnable.value || busy()) return
  const editor = editorRef.value
  clock.tick()
  const effort = { activeMs: clock.take(), runs: mode === 'examples' ? 1 : 0, submits: 0 }
  if (mode === 'examples' && draftKey.value) void recordEffort(draftKey.value, effort).catch(() => undefined)
  void run({
    mode,
    pack: current.pack,
    packHash: current.entry.pack,
    language: language.value,
    source: source.value,
    compile: async () => {
      if (editor && 'compile' in editor) return editor.compile()
      return { js: source.value, diagnostics: [] } // plain editor: JS runs as typed; TS needs the desktop editor (C# never gets here)
    },
    ...(mode === 'submit' ? { effort } : {}),
    onRecorded: (b) => (best.value = b),
  })
}

function addUsing(ns: string) {
  const { offset, text } = usingEdit(source.value, ns)
  editorRef.value?.insertText(offset, text)
}

function reveal(line: number, column: number) {
  editorRef.value?.revealLine(line, column)
}

const saveText = computed(
  () =>
    ({
      saved: 'Saved on this device',
      saving: 'Saving…',
      error: 'Not saved — storage failed',
      memory: 'Not saved — this browser is blocking storage. Copy your code before leaving.',
    })[saveState.value],
)

function switchLanguage(next: Language) {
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

  <div v-else class="workspace">
    <header class="ws-header">
      <RouterLink to="/challenges">← Challenges</RouterLink>
      <h1>{{ load.pack.meta.title }}</h1>
      <span class="badge">{{ load.pack.meta.difficulty }}</span>
      <label class="lang">
        <span class="visually-hidden">Language</span>
        <select :value="language" data-testid="language-select" @change="switchLanguage(($event.target as HTMLSelectElement).value as Language)">
          <option v-for="l in load.pack.meta.languages" :key="l" :value="l">{{ LANGUAGE_NAMES[l] }}</option>
        </select>
      </label>
      <span v-if="best !== null" class="best" data-testid="best-score">Best: {{ best }}</span>
      <p v-if="language === 'csharp' && banned.length" class="rules" data-testid="rules">
        <strong>Rules:</strong> you can't use
        <template v-for="(ns, i) in banned" :key="ns"><template v-if="i">, </template><code>{{ ns }}</code></template>
        in this challenge.
      </p>
    </header>

    <div class="pane-tabs" role="tablist" aria-label="Workspace panes">
      <button type="button" role="tab" :aria-selected="pane === 'problem'" data-testid="tab-problem" @click="pane = 'problem'">Problem</button>
      <button type="button" role="tab" :aria-selected="pane === 'code'" data-testid="tab-code" @click="pane = 'code'">Code &amp; results</button>
    </div>

    <section class="problem" :class="{ 'pane-hidden': pane !== 'problem' }" aria-label="Problem">
      <MarkdownBlock :source="statement" />
      <h2>Examples</h2>
      <ul class="examples">
        <li v-for="c in examples" :key="c.id">
          <code>{{ load.pack.meta.entry.name }}({{ c.args.map((a) => JSON.stringify(a)).join(', ') }})</code>
          → <code>{{ JSON.stringify(c.expected) }}</code>
        </li>
      </ul>
      <h2>Hints</h2>
      <ol v-if="hintsShown" class="hints">
        <li v-for="h in load.pack.hints.slice(0, hintsShown)" :key="h"><MarkdownBlock :source="h" /></li>
      </ol>
      <button v-if="hintsShown < load.pack.hints.length" type="button" @click="hintsShown++">
        {{ hintsShown ? 'Next hint' : 'Show a hint' }}
      </button>
      <p class="to-code"><button type="button" class="primary" @click="pane = 'code'">Start coding →</button></p>
      <details class="explanation">
        <summary>Explanation (spoilers)</summary>
        <MarkdownBlock :source="load.pack.explanation" />
      </details>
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
          <button type="button" :disabled="busy()" data-testid="run-examples" title="Ctrl/Cmd+Enter" @click="go('examples')">Run examples</button>
          <button type="button" :disabled="busy()" class="primary" data-testid="submit" title="Ctrl/Cmd+Shift+Enter" @click="go('submit')">Submit</button>
          <button type="button" :disabled="!busy()" data-testid="stop" @click="stop">Stop</button>
          <button type="button" :disabled="busy()" @click="reset">Reset</button>
          <FunctionStyleToggle :source="source" :language="language" :entry="load.pack.meta.entry.name" :disabled="busy()" @choose="chooseStyle" />
          <NamespaceMenu v-if="language === 'csharp'" :source="source" :banned="banned" @add="addUsing" />
          <!-- The hidden copy reserves the longest everyday text, so "Saving…" ⇄ "Saved" never reflows the toolbar. -->
          <span class="save" :class="{ 'status-bad': saveState === 'error' || saveState === 'memory' }">
            <span data-testid="save-state">{{ saveText }}</span>
            <span class="save-sizer" aria-hidden="true">Saved on this device</span>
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
          @run="go('examples')"
          @submit="go('submit')"
        />
        <CodeEditor
          v-else
          :key="modelUri"
          ref="editorRef"
          :model-uri="modelUri"
          :language="editorLanguage"
          :value="source"
          :declarations="declarationsFor(load.pack.meta)"
          :banned-namespaces="banned"
          :csharp-harness="language === 'csharp' ? csharpHarness(load.pack.meta) : undefined"
          class="editor"
          @change="onChange"
          @run="go('examples')"
          @submit="go('submit')"
        />
        <div aria-live="polite" class="results-wrap">
          <ResultsPanel
            :state="state"
            :parameters="load.pack.meta.entry.parameters"
            :stale="stale"
            :source="source"
            :banned="banned"
            @reveal="reveal"
            @add-using="addUsing"
          >
            <template #solved>
              <CompletionPanel
                v-if="state.kind === 'complete' && state.completion"
                :completion="state.completion"
                :language="language"
                :language-name="LANGUAGE_NAMES[language]"
                :next="next"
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
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  grid-template-areas: 'header header' 'problem code';
  gap: var(--space);
}
.pane-tabs,
.to-code {
  display: none;
}
@media (max-width: 900px) {
  .workspace {
    grid-template-columns: 1fr;
    grid-template-areas: 'header' 'tabs' 'problem' 'code';
  }
  .pane-tabs {
    grid-area: tabs;
    display: flex;
    gap: 0.5rem;
  }
  .pane-tabs [aria-selected='true'] {
    border-color: var(--accent);
    font-weight: 600;
  }
  .to-code {
    display: block;
  }
  .workspace .pane-hidden {
    display: none;
  }
}
.ws-header {
  grid-area: header;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.ws-header h1 {
  margin: 0;
  font-size: 1.4rem;
}
.rules {
  flex-basis: 100%;
  margin: 0;
  padding: 0.25rem 0.5rem;
  border-left: 4px solid var(--accent);
  background: var(--surface);
}
.badge {
  text-transform: capitalize;
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 0 0.6rem;
}
.problem {
  grid-area: problem;
}
.problem h2 {
  font-size: 1.05rem;
}
.code {
  grid-area: code;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.editor {
  height: 26rem;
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
.save {
  margin-left: auto;
  color: var(--muted);
  font-size: 0.9rem;
  display: inline-grid;
  justify-items: end;
}
.save > * {
  grid-area: 1 / 1;
}
.save-sizer {
  visibility: hidden;
}
.muted {
  color: var(--muted);
}
.lang-link + .lang-link::before {
  content: ' · ';
}
.examples code {
  overflow-wrap: anywhere;
}
.explanation {
  margin-top: 1rem;
}
</style>
