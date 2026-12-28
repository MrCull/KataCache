<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { scalingMessage, usingFix, type CaseVerdict, type ClassEntry, type Parameter, type QueryEntry, type Language } from '@practice/judge'
import { LANGUAGE_TRAITS, nameIn } from '../content/languages.ts'
import { runStatus } from '../workspace/runStatus.ts'
import type { RunState } from '../workspace/useRun.ts'
import type { Attempt } from '../storage/db.ts'
import { bestLabel, bestTitle, type BestRun } from '../workspace/yourWork.ts'
import CallTable from './CallTable.vue'
import DatasetTables from './query/DatasetTables.vue'
import QueryCompare from './query/QueryCompare.vue'

/**
 * `query` (query labs) shows datasets and rows as tables instead of JSON, and
 * `classEntry` (class-style challenges) shows each case's calls as a table.
 * `examples` are the ids of the cases the Problem tab shows: they're listed first, apart from the rest.
 */
const props = defineProps<{
  state: RunState
  testCount?: number
  elapsed?: number
  /** How far along the run looks, from runProgress: front-loaded so a long first load doesn't read as a long wait. */
  progress?: number | null
  unchanged?: boolean
  parameters: Parameter[]
  query?: QueryEntry | undefined
  classEntry?: ClassEntry | undefined
  /** Challenges tested by code: each case shows its test, and a types case shows types rather than values. */
  codeTest?: 'script' | 'types' | undefined
  /** Spells names as this language does, and names C#'s load stages. */
  language?: Language | undefined
  stale: boolean
  source: string
  banned: readonly string[]
  examples: readonly string[]
  /**
   * Before this visit's first run: the saved outcome of the last run, shown as a
   * compact summary (docs/decisions/2026-12-16-resume-state.md). `best` counts only
   * runs that reached the tests; `changed` is true when the code differs from that run's.
   */
  lastRun?: { attempt: Attempt; best: number | null; bestRun: BestRun | null; changed: boolean } | null
}>()
const emit = defineEmits<{ reveal: [line: number, column: number]; addUsing: [namespace: string] }>()

/** One "Add using" button per missing namespace, on the first error it would fix. */
const fixes = computed(() => {
  if (props.state.kind !== 'compile-error') return []
  const seen = new Set<string>()
  return props.state.diagnostics.map((d) => {
    const ns = usingFix(d.message, props.source, props.banned)
    if (!ns || seen.has(ns)) return null
    seen.add(ns)
    return ns
  })
})

const VERDICT_TEXT: Record<CaseVerdict['verdict'], string> = {
  passed: 'Passed',
  'wrong-answer': 'Wrong answer',
  'invalid-output': 'Wrong type returned',
  error: 'Error',
  timeout: 'Time limit reached',
  memory: 'Memory limit reached',
  'not-run': 'Not run',
}

const busyText = computed(() => {
  const state = props.state
  if (state.kind === 'running') return `Running tests… ${state.done} of ${state.total}`
  if (state.kind === 'preparing' || state.kind === 'compiling') return runStatus(state)?.text
  return null
})

const groups = computed(() => {
  if (props.state.kind !== 'complete') return []
  const cases = props.state.result.cases
  return [
    { label: 'Examples', cases: cases.filter((c) => props.examples.includes(c.caseId)) },
    { label: 'More tests', cases: cases.filter((c) => !props.examples.includes(c.caseId)) },
  ].filter((g) => g.cases.length > 0)
})
const logExample = computed(() => props.language && LANGUAGE_TRAITS[props.language].logExample)
const logs = computed(() => groups.value.flatMap((group) => group.cases.filter((c) => c.stdout)))

/** The first failing case, opened so the learner sees why: examples come first, as listed. */
const firstFailure = computed(() => groups.value.flatMap((g) => g.cases).find((c) => c.verdict !== 'passed')?.caseId)
const show = (v: unknown) => JSON.stringify(v)
/** An expected or returned value. A types case's are types, and null means the type must not compile. */
const showResult = (v: unknown) => (props.codeTest === 'types' ? (typeof v === 'string' ? v : 'a compile error') : show(v))

/** Query labs: the case View SQL opens, the first failure or else the first case. */
const sqlCase = computed(() => (props.query ? (firstFailure.value ?? groups.value[0]?.cases[0]?.caseId ?? null) : null))
const root = ref<HTMLElement | null>(null)
const failuresOnly = ref(false)
const visibleGroups = computed(() => {
  if (!failuresOnly.value) return groups.value
  return groups.value
    .map((g) => ({ ...g, cases: g.cases.filter((c) => c.verdict !== 'passed') }))
    .filter((g) => g.cases.length)
})
watch(() => props.state, () => { failuresOnly.value = false })

/** The nearest ancestor that scrolls on its own, if any. */
function scrollBox(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p
  }
  return null
}
/** Opens a case and brings its SQL into view. */
async function viewSql(caseId: string) {
  const item = root.value?.querySelector<HTMLElement>(`[data-case="${CSS.escape(caseId)}"]`)
  const details = item?.querySelector('details')
  if (!item || !details) return
  details.open = true
  await nextTick()
  const sql = item.querySelector<HTMLDetailsElement>('[data-testid=sql]')
  if (sql) sql.open = true
  const target = sql ?? details
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  // Wide screens: scroll Results in their own box, so the page and the editor stay put.
  const box = scrollBox(target)
  if (box) {
    const header = root.value?.querySelector('header')?.offsetHeight ?? 0
    box.scrollTo({ top: box.scrollTop + target.getBoundingClientRect().top - box.getBoundingClientRect().top - header - 8, behavior })
  } else target.scrollIntoView({ block: 'start', behavior })
  target.querySelector<HTMLElement>('summary')?.focus({ preventScroll: true })
}
</script>

<template>
  <section ref="root" class="results" aria-labelledby="results-heading">
    <slot v-if="state.kind === 'complete'" name="solved" />
    <header tabindex="-1">
      <h2 id="results-heading">
        <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 6 6 6-6 6m9 0h7" /></svg>
        Test results
      </h2>
      <span v-if="unchanged" id="run-hint" class="muted" data-testid="run-hint">Change your code to run again</span>
      <span v-else-if="testCount && state.kind !== 'complete'" class="muted">{{ testCount }} test cases</span>
      <label v-if="state.kind === 'complete' && firstFailure && state.result.passed" class="failure-filter">
        <input v-model="failuresOnly" type="checkbox" /> Failures only
      </label>
      <slot name="tools" />
    </header>
    <p v-if="stale && state.kind !== 'idle'" class="stale" data-testid="stale-results">
      These results are for an earlier edit.
    </p>

    <!-- A types challenge runs nothing, so it has nothing to log. -->
    <details v-if="language && !busyText && codeTest !== 'types'" class="console" :open="logs.length > 0">
      <summary>Console<span v-if="logs.length"> · {{ logs.length }} {{ logs.length === 1 ? 'test' : 'tests' }}</span><span v-if="logExample" class="hint">If stuck, log values like this: <code>{{ logExample }}</code></span></summary>
      <p v-if="!logExample" class="muted">SQLite has no console. If stuck, use SELECT to inspect values in the actual rows.</p>
      <p v-else-if="!logs.length" class="muted">Put a line like that inside your code and run the tests: what it prints shows here, for each test.</p>
      <div v-else class="log-lines">
        <div v-for="c in logs" :key="c.caseId">
          <!-- A failed test's heading is red, with a cross so colour isn't the only sign. -->
          <strong v-if="c.verdict === 'passed'">{{ c.caseId }}</strong>
          <strong v-else class="failed">✗ {{ c.caseId }}<span class="visually-hidden"> (failed)</span></strong>
          <pre>{{ c.stdout }}</pre>
        </div>
      </div>
    </details>

    <div v-if="state.kind === 'idle' && lastRun" class="last-run" data-testid="last-run">
      <p class="summary" data-testid="last-run-summary">
        <strong v-if="lastRun.best === 100" class="status-ok">✓ Solved</strong>
        <template v-if="lastRun.best === 100"> · </template>
        <template v-if="lastRun.attempt.outcome === 'compile-error'">Your last run didn't compile</template>
        <template v-else>Last run {{ lastRun.attempt.passed }}/{{ lastRun.attempt.total }} passed</template>
        <!-- The best only adds something when it beats the last run: otherwise it's the same numbers twice. -->
        <template v-if="lastRun.best !== null && lastRun.best !== 100 && (lastRun.attempt.outcome === 'compile-error' || lastRun.best > lastRun.attempt.score)">
          · <span class="partial-score" :title="bestTitle(lastRun.best, lastRun.bestRun)" data-testid="last-run-best">best run {{ bestLabel(lastRun.best, lastRun.bestRun) }}</span>
        </template>
      </p>
      <p v-if="lastRun.changed" class="changed" data-testid="last-run-changed">Code changed since your last run.</p>
      <ol v-if="lastRun.attempt.cases.length" class="ticks" aria-label="Tests in your last run">
        <li v-for="c in lastRun.attempt.cases" :key="c.caseId" :class="c.verdict === 'passed' ? 'status-ok' : 'status-bad'">
          {{ c.verdict === 'passed' ? '✓' : '✗' }} <code>{{ c.caseId }}</code><span class="visually-hidden">{{ c.verdict === 'passed' ? ' passed' : ' failed' }}</span>
        </li>
      </ol>
      <slot name="resume" />
      <p class="muted">Run the tests to see each case in full.</p>
    </div>
    <div v-else-if="state.kind === 'idle'" class="placeholder">
      <svg class="ready" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M16 10H10a4 4 0 0 0-4 4v22a4 4 0 0 0 4 4h28a4 4 0 0 0 4-4V14a4 4 0 0 0-4-4h-6" />
        <rect x="16" y="6" width="16" height="8" rx="3" />
        <path d="m17 27 5 5 10-11" />
      </svg>
      <strong>Ready to test your code</strong>
      <p class="muted">Run tests to compare your output with the expected results.</p>
    </div>
    <div v-else-if="busyText" class="placeholder">
      <div class="stage">
        <span class="spinner" aria-hidden="true"></span>
        <strong role="status" :data-testid="language === 'csharp' && state.kind === 'compiling' && state.stage ? 'loading-csharp' : 'run-stage'">{{ busyText }}</strong>
        <span v-if="progress != null" class="timer" aria-hidden="true">{{ progress }}%</span>
      </div>
      <div class="meter" aria-hidden="true">
        <span v-if="progress != null" class="fill" :style="{ width: progress + '%' }"></span>
        <span v-else class="indeterminate"></span>
      </div>
      <p v-if="state.kind === 'running' && query && !state.done" class="muted">Running your query against the first SQLite dataset.</p>
      <p v-else-if="language === 'csharp' && state.kind === 'compiling' && state.stage !== 'compiling'" class="muted">
        The first run loads .NET{{ query ? ' and EF Core' : '' }} in your browser. Later runs reuse it.
      </p>
      <p v-else-if="(elapsed ?? 0) >= 5" class="muted">You can stop this run and keep your code.</p>
    </div>
    <p v-else-if="state.kind === 'cancelled'" role="status" data-testid="run-cancelled">
      Stopped. Your code is unchanged and nothing was scored.
    </p>
    <div v-else-if="state.kind === 'failed'" role="alert" class="status-bad" data-testid="run-failed">
      <p>{{ state.message }}</p>
    </div>
    <div v-else-if="state.kind === 'compile-error'" class="status-bad" data-testid="compile-errors">
      <p>Your code has {{ state.diagnostics.length === 1 ? 'an error' : `${state.diagnostics.length} errors` }}, so nothing ran.<template v-if="state.unscored"> This is the starter code, so this run wasn't scored.</template></p>
      <ul>
        <li v-for="(d, i) in state.diagnostics" :key="i">
          <button type="button" class="link" @click="emit('reveal', d.line, d.column)">Line {{ d.line }}</button>:
          {{ d.message }}
          <button v-if="fixes[i]" type="button" class="fix" :data-testid="`fix-${fixes[i]}`" @click="emit('addUsing', fixes[i]!)">
            Add <code>using {{ fixes[i] }};</code>
          </button>
        </li>
      </ul>
    </div>

    <template v-else-if="state.kind === 'complete'">
      <p class="summary" data-testid="run-summary">
        <strong :class="state.result.passed === state.result.total ? 'status-ok' : 'status-bad'">
          {{ state.result.passed === state.result.total ? '✓' : '✗' }}
          Passed {{ state.result.passed }} of {{ state.result.total }} tests
        </strong>
        <template v-if="!state.unscored">
          <span> · Score {{ state.result.score }}</span>
          <span v-if="state.best !== undefined"> · Your best {{ state.best }}</span>
        </template>
        <template v-if="sqlCase">
          · <button type="button" class="link" data-testid="view-sql" @click="viewSql(sqlCase)">View SQL</button>
        </template>
      </p>
      <!-- Only when the work grew clearly faster than the statement's goal (docs/decisions/2026-12-17-scaling-note.md). -->
      <p v-if="state.result.scaling" class="scaling" role="note" data-testid="scaling-note">
        <strong>Scaling.</strong> {{ scalingMessage(state.result.scaling) }}
      </p>
      <!-- Only beside a failure: comparing references can be deliberate, and passing tests say it was right. -->
      <ul v-if="state.warnings && firstFailure" class="scaling warnings" aria-label="Worth checking in your code" data-testid="compile-warnings">
        <li v-for="(d, i) in state.warnings" :key="i">
          <button type="button" class="link" @click="emit('reveal', d.line, d.column)">Line {{ d.line }}</button>:
          {{ d.message }}
        </li>
      </ul>
      <p v-if="state.unscored" class="muted" data-testid="starter-unscored">This is the starter code, so this run wasn't scored. Write your solution and run again.</p>

      <template v-for="g in visibleGroups" :key="g.label">
      <h3 class="group">{{ g.label }}</h3>
      <ol class="cases">
        <li v-for="c in g.cases" :key="c.caseId" :data-testid="`case-${c.caseId}`" :data-case="c.caseId" class="case">
          <!-- Beside the case, not in its summary (which would toggle it) or its body (hidden while it's shut). -->
          <button v-if="query && c.sql" type="button" class="link case-sql" :data-testid="`sql-${c.caseId}`" :aria-label="`SQL for ${c.caseId}`" @click="viewSql(c.caseId)">SQL</button>
          <details :open="c.caseId === firstFailure">
            <summary>
              <span :class="c.verdict === 'passed' ? 'status-ok' : 'status-bad'">{{ c.verdict === 'passed' ? '✓' : '✗' }}</span>
              {{ VERDICT_TEXT[c.verdict] }} — <code>{{ c.caseId }}</code>
            </summary>
            <!-- Query labs lead with why and the results (side by side when they fit), then the SQL; the dataset waits behind a click. -->
            <div v-if="query" class="query">
              <pre v-if="c.detail" class="detail why">{{ c.detail }}</pre>
              <QueryCompare :model="query.model" :dto="query.returns" :expected="c.expected" :actual="c.actual" :passed="c.verdict === 'passed'" />
              <details v-if="c.sql" class="more" open data-testid="sql">
                <summary>{{ c.sql.length === 1 ? 'SQL' : `SQL (${c.sql.length} commands)` }}</summary>
                <p v-if="c.sql.length === 0" class="muted">No SQL ran.</p>
                <pre v-for="(cmd, k) in c.sql" :key="k" class="sql">{{ cmd }}</pre>
              </details>
              <details class="more" data-testid="dataset">
                <summary>Dataset</summary>
                <DatasetTables :model="query.model" :dataset="c.args[0]" />
              </details>
              <details v-if="c.stdout" class="more" open>
                <summary>Console output</summary>
                <pre class="stdout">{{ c.stdout }}</pre>
              </details>
            </div>
            <dl v-else-if="classEntry" class="calls">
              <dt class="wide">Calls</dt>
              <dd class="wide">
                <CallTable :entry="classEntry" :args="c.args" :expected="c.expected" :actual="c.actual ?? []" :failed-call="c.failedCall" :language="language" />
              </dd>
              <template v-if="c.detail">
                <dt>Details</dt>
                <dd><pre class="detail">{{ c.detail }}</pre></dd>
              </template>
              <template v-if="c.stdout">
                <dt>Console output</dt>
                <dd><pre class="stdout">{{ c.stdout }}</pre></dd>
              </template>
            </dl>
            <dl v-else>
              <template v-if="codeTest">
                <dt>Test</dt>
                <dd><pre class="test-code" data-testid="test-code">{{ c.args[0] }}</pre></dd>
              </template>
              <template v-for="(p, j) in codeTest ? [] : parameters" :key="p.name">
                <dt>{{ nameIn(language, p.name) }}</dt>
                <dd><code>{{ show(c.args[j]) }}</code></dd>
              </template>
              <dt>Expected</dt>
              <dd class="expected"><code data-testid="expected">{{ showResult(c.expected) }}</code></dd>
              <template v-if="c.actual !== undefined">
                <dt>Your result</dt>
                <dd :class="{ mismatch: c.verdict !== 'passed' }"><code data-testid="actual">{{ showResult(c.actual) }}</code></dd>
              </template>
              <template v-if="c.detail && c.verdict === 'wrong-answer'">
                <dt>{{ codeTest ? 'Why' : 'Difference' }}</dt>
                <dd data-testid="difference">{{ c.detail }}</dd>
              </template>
              <template v-else-if="c.detail">
                <dt>Details</dt>
                <dd><pre class="detail">{{ c.detail }}</pre></dd>
              </template>
              <template v-if="c.stdout">
                <dt>Console output</dt>
                <dd><pre class="stdout">{{ c.stdout }}</pre></dd>
              </template>
            </dl>
          </details>
        </li>
      </ol>
      </template>
    </template>
  </section>
</template>

<style scoped>
.results {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: 0 var(--panel-pad) 1rem;
}
header, h2, .stage {
  display: flex;
  gap: 0.55rem;
  align-items: center;
}
header {
  position: sticky;
  z-index: 1;
  top: 0;
  background: var(--surface);
  flex-wrap: wrap;
  padding: 0.45rem var(--panel-pad);
  min-height: 3rem;
  margin: 0 calc(-1 * var(--panel-pad)) 0.65rem;
  border-bottom: 1px solid var(--border);
  font-size: 0.84rem;
}
.console {
  margin-bottom: 0.65rem;
  padding: 0.45rem 0.7rem;
  background: var(--surface-2);
  border-radius: var(--radius);
  font-size: 0.85rem;
}
.console summary {
  cursor: pointer;
  font-weight: 600;
}
.console .hint {
  margin-left: 0.75rem;
  font-weight: 400;
  color: var(--muted);
}
.log-lines {
  max-height: 10rem;
  overflow: auto;
  overflow-wrap: anywhere;
}
.log-lines strong {
  display: block;
  color: var(--accent);
  margin-top: 0.5rem;
}
.log-lines strong.failed {
  color: var(--bad);
}
.failure-filter {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  cursor: pointer;
  color: var(--muted);
}
.failure-filter input {
  accent-color: var(--accent);
  margin: 0;
}
.more {
  scroll-margin-top: calc(var(--nav-height) + 1rem);
}
h2 {
  font-size: 1rem;
  font-weight: 630;
  margin: 0 auto 0 0;
  white-space: nowrap;
}
h2 .glyph {
  color: var(--accent);
}
.placeholder {
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1;
  align-items: center;
  text-align: center;
  padding: 0.5rem 0;
  gap: 0.4rem;
}
.placeholder strong {
  font-weight: 610;
  font-size: 1.05rem;
}
.placeholder p {
  margin: 0;
  font-size: 0.95rem;
}
.ready {
  width: 3.25rem;
  height: 3.25rem;
  margin-bottom: 0.35rem;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 0.55rem;
  border-radius: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.spinner {
  width: 1.2rem;
  height: 1.2rem;
  border-radius: 50%;
  border: 2px solid var(--border);
  border-top-color: var(--accent);
  border-right-color: var(--accent);
  animation: spin 0.8s linear infinite;
}
.timer {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.meter {
  margin: 0.65rem 0;
  width: min(24rem, 92%);
  height: 0.36rem;
  border-radius: 4px;
  overflow: hidden;
  background: var(--surface-2);
}
.meter span {
  display: block;
  height: 100%;
  background: var(--accent-bright);
  border-radius: inherit;
}
.fill {
  transition: width 0.25s linear;
}
.indeterminate {
  width: 35%;
  animation: sweep 1.35s ease-in-out alternate infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
@keyframes sweep {
  to { transform: translateX(186%); }
}
.summary {
  margin: 0;
}
.summary + .muted {
  font-size: 0.9rem;
  margin: 0.35rem 0 0;
}
.expected {
  color: var(--ok);
}
.mismatch {
  color: var(--bad);
}

.last-run .summary {
  margin: 0 0 0.4rem;
}
.changed {
  margin: 0 0 0.4rem;
  padding: 0.2rem 0.5rem;
  border-left: 3px solid var(--accent);
  background: var(--surface);
}
.scaling {
  margin: 0.5rem 0 0;
  padding: 0.3rem 0.6rem;
  border-left: 3px solid var(--accent);
  background: var(--surface);
  font-size: 0.9rem;
}
.warnings {
  list-style: none;
}
.ticks {
  display: flex;
  flex-wrap: wrap;
  gap: 0.38rem;
  list-style: none;
  margin: 0 0 0.5rem;
  padding: 0;
  font-size: 0.85rem;
}
.ticks li {
  padding: 0.25rem 0.52rem;
  border-radius: 6px;
  background: color-mix(in srgb, currentColor 7%, var(--surface));
}
.muted {
  color: var(--muted);
}
.stale {
  background: var(--surface);
  border-left: 4px solid var(--accent);
  padding: 0.25rem 0.5rem;
  margin-top: 0;
}
.group {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--muted);
  margin: 0.75rem 0 0.25rem;
}
.cases {
  list-style: none;
  padding: 0;
  margin: 0;
}
.cases li {
  border-top: 1px solid var(--border);
  padding: 0.55rem 0;
}
summary {
  cursor: pointer;
  font-weight: 550;
  font-size: 0.95rem;
  overflow-wrap: anywhere;
}
summary::marker {
  color: var(--muted);
}
summary:hover {
  color: var(--accent);
}
summary code {
  font-size: 0.9rem;
  font-weight: 450;
}
dl {
  display: grid;
  grid-template-columns: minmax(0, max-content) minmax(0, 1fr);
  gap: 0.25rem 0.75rem;
  margin: 0.5rem 0 0.25rem 1.25rem;
  background: var(--bg);
  padding: 0.7rem 1rem;
  border-radius: var(--radius);
  font-size: 0.93rem;
}
dt {
  color: var(--muted);
}
dd {
  margin: 0;
  overflow-wrap: anywhere;
}
.query {
  display: grid;
  gap: 0.6rem;
  grid-template-columns: minmax(0, 1fr);
  margin: 0.5rem 0 0.25rem 1.25rem;
  min-width: 0;
}
.why {
  margin: 0;
  font-family: inherit;
  overflow-wrap: anywhere;
}
.case {
  position: relative;
}
/* The per-case SQL link sits on the case's summary row, at its right. */
.case:has(.case-sql) > details > summary {
  padding-right: 2.5rem;
}
.case-sql {
  position: absolute;
  top: 0.55rem;
  right: 0;
  font-size: 0.85rem;
}
.more > summary {
  color: var(--muted);
  margin-bottom: 0.2rem;
}
.sql {
  font-family: var(--mono);
  font-size: 0.85rem;
  padding: 0.5rem 0.6rem;
  border-radius: var(--radius);
  background: var(--surface-2);
  overflow-x: auto;
  white-space: pre;
}
.sql + .sql {
  margin-top: 0.4rem;
}
.calls .wide {
  grid-column: 1 / -1;
}
pre {
  margin: 0;
  white-space: pre-wrap;
}
.test-code {
  font-family: var(--mono);
  font-size: 0.85rem;
}
.fix {
  margin-left: 0.5rem;
  font-size: 0.85rem;
}
.link {
  background: none;
  border: none;
  padding: 0;
  color: var(--accent);
  text-decoration: underline;
}
@media (min-width: 901px) and (max-height: 820px) {
  header {
    padding-block: 0.2rem;
    margin-bottom: 0.4rem;
    min-height: 2.4rem;
  }
  .group {
    margin: 0.4rem 0 0.15rem;
  }
  .cases li {
    padding-block: 0.36rem;
  }
  .case-sql {
    top: 0.36rem;
  }
  .query {
    margin-top: 0.25rem;
    gap: 0.3rem;
  }
  dl {
    gap: 0.1rem 0.75rem;
    margin: 0.25rem 0;
    padding-block: 0.4rem;
  }
}
@media (max-width: 900px) {
  .placeholder {
    min-height: 9rem;
  }
  .query, dl {
    margin-inline-start: 0;
  }
  dl {
    padding: 0.55rem;
  }
}
</style>
