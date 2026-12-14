<script setup lang="ts">
import { computed } from 'vue'
import { usingFix, type CaseVerdict, type Parameter, type QueryEntry } from '@practice/judge'
import type { RunState } from '../workspace/useRun.ts'
import DatasetTables from './query/DatasetTables.vue'
import ResultRows from './query/ResultRows.vue'

/** `query` (query labs) shows datasets and rows as tables instead of JSON. */
const props = defineProps<{ state: RunState; parameters: Parameter[]; query?: QueryEntry | undefined; stale: boolean; source: string; banned: readonly string[] }>()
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

const firstFailure = computed(() =>
  props.state.kind === 'complete' ? props.state.result.cases.findIndex((c) => c.verdict !== 'passed') : -1,
)
const show = (v: unknown) => JSON.stringify(v)
</script>

<template>
  <section class="results" aria-labelledby="results-heading">
    <h2 id="results-heading">Results</h2>
    <p v-if="stale && state.kind !== 'idle'" class="stale" data-testid="stale-results">
      These results are for an earlier edit.
    </p>

    <p v-if="state.kind === 'idle'" class="muted">Run the examples to check your approach, then submit all tests.</p>
    <p v-else-if="state.kind === 'preparing'" role="status">Starting the runner…</p>
    <p v-else-if="state.kind === 'compiling'" role="status">Checking your code…</p>
    <p v-else-if="state.kind === 'running'" role="status">
      Running… {{ state.done }} of {{ state.total }} {{ state.mode === 'examples' ? 'examples' : 'tests' }}
    </p>
    <p v-else-if="state.kind === 'cancelled'" role="status" data-testid="run-cancelled">
      Stopped. Your code is unchanged and nothing was scored.
    </p>
    <div v-else-if="state.kind === 'failed'" role="alert" class="status-bad" data-testid="run-failed">
      <p>{{ state.message }}</p>
    </div>
    <div v-else-if="state.kind === 'compile-error'" class="status-bad" data-testid="compile-errors">
      <p>Your code has {{ state.diagnostics.length === 1 ? 'an error' : `${state.diagnostics.length} errors` }}, so nothing ran.</p>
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
          Passed {{ state.result.passed }} of {{ state.result.total }}
          {{ state.mode === 'examples' ? 'examples' : 'tests' }}
        </strong>
        <span v-if="state.mode === 'submit'"> · Score {{ state.result.score }}</span>
        <span v-if="state.mode === 'submit' && state.best !== undefined"> · Your best {{ state.best }}</span>
      </p>
      <slot name="solved" />
      <p v-if="state.mode === 'examples' && state.result.passed === state.result.total" class="muted">
        Examples pass. Submit to run the full test suite.
      </p>
      <ol class="cases">
        <li v-for="(c, i) in state.result.cases" :key="c.caseId" :data-testid="`case-${c.caseId}`">
          <details :open="i === firstFailure">
            <summary>
              <span :class="c.verdict === 'passed' ? 'status-ok' : 'status-bad'">{{ c.verdict === 'passed' ? '✓' : '✗' }}</span>
              {{ VERDICT_TEXT[c.verdict] }} — <code>{{ c.caseId }}</code>
            </summary>
            <dl v-if="query" class="query">
              <dt>Dataset</dt>
              <dd><DatasetTables :model="query.model" :dataset="c.args[0]" /></dd>
              <dt>Expected</dt>
              <dd data-testid="expected"><ResultRows :model="query.model" :dto="query.returns" :rows="c.expected" /></dd>
              <template v-if="c.actual !== undefined">
                <dt>Your result</dt>
                <dd data-testid="actual"><ResultRows :model="query.model" :dto="query.returns" :rows="c.actual" /></dd>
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
  </section>
</template>

<style scoped>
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
