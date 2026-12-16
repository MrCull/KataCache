<script setup lang="ts">
import { computed } from 'vue'
import { usingFix, type CaseVerdict, type ClassEntry, type Parameter, type QueryEntry } from '@practice/judge'
import type { RunState } from '../workspace/useRun.ts'
import type { Attempt } from '../storage/db.ts'
import CallTable from './CallTable.vue'
import DatasetTables from './query/DatasetTables.vue'
import ResultRows from './query/ResultRows.vue'

/**
 * `query` (query labs) shows datasets and rows as tables instead of JSON, and
 * `classEntry` (class-style challenges) shows each case's calls as a table.
 * `examples` are the ids of the cases the Problem tab shows: they're listed first, apart from the rest.
 */
const props = defineProps<{
  state: RunState
  parameters: Parameter[]
  query?: QueryEntry | undefined
  classEntry?: ClassEntry | undefined
  /** Name methods as C# does, in the calls table. */
  csharp?: boolean
  stale: boolean
  source: string
  banned: readonly string[]
  examples: readonly string[]
  /**
   * Before this visit's first run: the saved outcome of the last run, shown as a
   * compact summary (docs/decisions/2026-12-16-resume-state.md). `best` counts only
   * runs that reached the tests; `changed` is true when the code differs from that run's.
   */
  lastRun?: { attempt: Attempt; best: number | null; changed: boolean } | null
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

const groups = computed(() => {
  if (props.state.kind !== 'complete') return []
  const cases = props.state.result.cases
  return [
    { label: 'Examples', cases: cases.filter((c) => props.examples.includes(c.caseId)) },
    { label: 'More tests', cases: cases.filter((c) => !props.examples.includes(c.caseId)) },
  ].filter((g) => g.cases.length > 0)
})
/** The first failing case, opened so the learner sees why: examples come first, as listed. */
const firstFailure = computed(() => groups.value.flatMap((g) => g.cases).find((c) => c.verdict !== 'passed')?.caseId)
const show = (v: unknown) => JSON.stringify(v)
</script>

<template>
  <section class="results" aria-labelledby="results-heading">
    <h2 id="results-heading">Results</h2>
    <p v-if="stale && state.kind !== 'idle'" class="stale" data-testid="stale-results">
      These results are for an earlier edit.
    </p>

    <div v-if="state.kind === 'idle' && lastRun" class="last-run" data-testid="last-run">
      <p class="summary" data-testid="last-run-summary">
        <strong v-if="lastRun.best === 100" class="status-ok">✓ Solved</strong>
        <template v-if="lastRun.best === 100"> · </template>
        <template v-if="lastRun.attempt.outcome === 'compile-error'">Your last run didn't compile</template>
        <template v-else>Last run {{ lastRun.attempt.passed }}/{{ lastRun.attempt.total }}</template>
        <template v-if="lastRun.best !== null && lastRun.best !== 100"> · Best {{ lastRun.best }}</template>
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
    <p v-else-if="state.kind === 'idle'" class="muted">Run the tests to check your code. Every run of your own code is scored and saved.</p>
    <p v-else-if="state.kind === 'preparing'" role="status">Starting the runner…</p>
    <p v-else-if="state.kind === 'compiling' && state.coldStart" role="status" data-testid="loading-csharp">
      Preparing C#…
    </p>
    <p v-else-if="state.kind === 'compiling'" role="status">Checking your code…</p>
    <p v-else-if="state.kind === 'running'" role="status">
      Running tests… {{ state.done }} of {{ state.total }}
    </p>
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
      </p>
      <p v-if="state.unscored" class="muted" data-testid="starter-unscored">This is the starter code, so this run wasn't scored. Write your solution and run again.</p>
      <slot name="solved" />
      <template v-for="g in groups" :key="g.label">
      <h3 class="group">{{ g.label }}</h3>
      <ol class="cases">
        <li v-for="c in g.cases" :key="c.caseId" :data-testid="`case-${c.caseId}`">
          <details :open="c.caseId === firstFailure">
            <summary>
              <span :class="c.verdict === 'passed' ? 'status-ok' : 'status-bad'">{{ c.verdict === 'passed' ? '✓' : '✗' }}</span>
              {{ VERDICT_TEXT[c.verdict] }} — <code>{{ c.caseId }}</code>
            </summary>
            <!-- Query labs lead with why and the two results side by side, then the SQL; the dataset waits behind a click. -->
            <div v-if="query" class="query">
              <pre v-if="c.detail" class="detail why">{{ c.detail }}</pre>
              <div class="compare">
                <figure>
                  <figcaption>Expected</figcaption>
                  <div data-testid="expected"><ResultRows :model="query.model" :dto="query.returns" :rows="c.expected" /></div>
                </figure>
                <figure v-if="c.actual !== undefined">
                  <figcaption>Your result</figcaption>
                  <div data-testid="actual"><ResultRows :model="query.model" :dto="query.returns" :rows="c.actual" /></div>
                </figure>
              </div>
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
                <CallTable :entry="classEntry" :args="c.args" :expected="c.expected" :actual="c.actual ?? []" :failed-call="c.failedCall" :csharp="csharp" />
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
              <template v-for="(p, j) in parameters" :key="p.name">
                <dt>{{ p.name }}</dt>
                <dd><code>{{ show(c.args[j]) }}</code></dd>
              </template>
              <dt>Expected</dt>
              <dd><code data-testid="expected">{{ show(c.expected) }}</code></dd>
              <template v-if="c.actual !== undefined">
                <dt>Your result</dt>
                <dd><code data-testid="actual">{{ show(c.actual) }}</code></dd>
              </template>
              <template v-if="c.detail">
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
.last-run .summary {
  margin: 0 0 0.4rem;
}
.changed {
  margin: 0 0 0.4rem;
  padding: 0.2rem 0.5rem;
  border-left: 3px solid var(--accent);
  background: var(--surface);
}
.ticks {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.9rem;
  list-style: none;
  margin: 0 0 0.5rem;
  padding: 0;
  font-size: 0.85rem;
}
.results h2 {
  font-size: 1.1rem;
  margin: 0 0 0.5rem;
}
.muted {
  color: var(--muted);
}
.stale {
  background: var(--surface);
  border-left: 4px solid var(--accent);
  padding: 0.25rem 0.5rem;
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
  padding: 0.35rem 0;
}
summary {
  cursor: pointer;
}
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.25rem 0.75rem;
  margin: 0.5rem 0 0.25rem 1.25rem;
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
  margin: 0.5rem 0 0.25rem 1.25rem;
  min-width: 0;
}
.why {
  margin: 0;
  font-family: inherit;
}
.compare {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 0.6rem 1rem;
}
figure {
  margin: 0;
  min-width: 0;
  overflow-x: auto;
}
figcaption,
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
</style>
