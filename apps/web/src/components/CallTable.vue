<script setup lang="ts">
import { computed, ref } from 'vue'
import { snakeCase, VOID, callText, constructorText, type Call, type ClassEntry } from '@practice/judge'

/**
 * One class-style case as a table: the constructor, then each call with what
 * it should return and, after a run, what the learner's class returned. The
 * call that went wrong is marked. Long cases show the start and the rows
 * around that call, with a button for the rest.
 */
const props = defineProps<{
  entry: ClassEntry
  args: unknown[]
  expected: unknown
  /** Results so far, after a run (absent on the Problem tab). */
  actual?: unknown
  /** 0 for the constructor, then from 1 (CaseVerdict.failedCall). */
  failedCall?: number | undefined
  /** Method names as C# spells them (PascalCase). */
  python?: boolean
  csharp?: boolean
}>()

/** Above this many calls, only the start and the rows around the failure are shown at first. */
const SHORT = 40
const HEAD = 10
const AROUND = 5

const calls = computed(() => (props.args[1] ?? []) as Call[])
const expected = computed(() => (props.expected ?? []) as unknown[])
const results = computed(() => (Array.isArray(props.actual) ? props.actual : null))
const voids = computed(() => new Set(props.entry.methods.filter((m) => m.returns === VOID).map((m) => m.name)))
const showAll = ref(false)

type Row = { kind: 'call'; index: number } | { kind: 'gap'; hidden: number }

const rows = computed<Row[]>(() => {
  const n = calls.value.length
  const shown = new Set<number>()
  if (showAll.value || n <= SHORT) for (let i = 0; i < n; i++) shown.add(i)
  else {
    for (let i = 0; i < HEAD; i++) shown.add(i)
    const f = props.failedCall ? props.failedCall - 1 : -1
    if (f >= 0) for (let i = Math.max(0, f - AROUND); i <= Math.min(n - 1, f + 1); i++) shown.add(i)
  }
  const out: Row[] = []
  let hidden = 0
  for (let i = 0; i < n; i++) {
    if (shown.has(i)) {
      if (hidden) out.push({ kind: 'gap', hidden })
      hidden = 0
      out.push({ kind: 'call', index: i })
    } else hidden++
  }
  if (hidden) out.push({ kind: 'gap', hidden })
  return out
})

const show = (v: unknown) => JSON.stringify(v)
const isVoid = (i: number) => voids.value.has(String(calls.value[i]![0]))
const failed = (i: number) => props.failedCall === i + 1

/** What the learner's class gave for call i: a value, "threw", or nothing (not reached). */
function yours(i: number): string {
  if (failed(i) && results.value && results.value.length <= i) return 'threw'
  if (!results.value || i >= results.value.length) return ''
  return isVoid(i) ? '' : show(results.value[i])
}
</script>

<template>
  <div class="call-table">
    <table data-testid="call-table">
      <thead>
        <tr>
          <th scope="col" class="num">#</th>
          <th scope="col">Call</th>
          <th scope="col">Expected</th>
          <th v-if="results" scope="col">Yours</th>
        </tr>
      </thead>
      <tbody>
        <tr :class="{ bad: failedCall === 0 }">
          <td class="num"></td>
          <td><code>{{ constructorText(entry, (args[0] ?? []) as unknown[]).slice(python ? 4 : 0) }}</code></td>
          <td></td>
          <td v-if="results">{{ failedCall === 0 ? 'threw' : '' }}</td>
        </tr>
        <template v-for="row in rows" :key="row.kind === 'call' ? row.index : `gap-${row.hidden}`">
          <tr v-if="row.kind === 'gap'" class="gap">
            <td></td>
            <td :colspan="results ? 3 : 2">⋯ {{ row.hidden }} more {{ row.hidden === 1 ? 'call' : 'calls' }}</td>
          </tr>
          <tr v-else :class="{ bad: failed(row.index) }" :data-testid="failed(row.index) ? 'failed-call' : undefined">
            <td class="num">{{ row.index + 1 }}</td>
            <td><code>{{ python ? callText(calls[row.index]!).replace(/^\w+/, snakeCase) : callText(calls[row.index]!, csharp) }}</code></td>
            <td><code v-if="!isVoid(row.index)">{{ show(expected[row.index]) }}</code></td>
            <td v-if="results"><code v-if="yours(row.index)">{{ yours(row.index) }}</code></td>
          </tr>
        </template>
      </tbody>
    </table>
    <button v-if="!showAll && calls.length > SHORT" type="button" class="link" data-testid="show-all-calls" @click="showAll = true">
      Show all {{ calls.length }} calls
    </button>
  </div>
</template>

<style scoped>
.call-table {
  overflow-x: auto;
}
table {
  border-collapse: collapse;
  font-size: 0.85rem;
}
th,
td {
  text-align: left;
  padding: 0.1rem 0.6rem 0.1rem 0;
  vertical-align: top;
}
th {
  color: var(--muted);
  font-weight: 500;
}
.num {
  color: var(--muted);
  text-align: right;
  padding-left: 0.5rem;
  font-variant-numeric: tabular-nums;
}
tr.bad td {
  background: color-mix(in oklab, var(--bad) 14%, transparent);
}
tr.bad td:first-child {
  box-shadow: inset 3px 0 0 var(--bad);
}
.gap td {
  color: var(--muted);
}
.link {
  background: none;
  border: none;
  padding: 0;
  margin-top: 0.25rem;
  color: var(--accent);
  text-decoration: underline;
  cursor: pointer;
}
</style>
