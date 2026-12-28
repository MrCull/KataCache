<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { isCodeTested, type Language } from '@practice/judge'
import { nameIn } from '../content/languages.ts'
import { textFor } from '@practice/content'
import type { ChallengePack } from '../content/catalogue.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import MarkdownBlock from './MarkdownBlock.vue'
import CallTable from './CallTable.vue'
import ResultRows from './query/ResultRows.vue'
import ReferenceCode from './ReferenceCode.vue'
import QueryData from './query/QueryData.vue'

/**
 * The statement side of the solve page: Description, query Data, Hints and Solutions.
 * Key it on challenge and language, so hints and the solution start hidden each time.
 * Using help never costs points; it tags the solve (docs/decisions/2026-12-14-visual-design.md).
 */
const props = defineProps<{ pack: ChallengePack; language: Language; solved: boolean; wrapLines?: boolean; editorReady?: boolean }>()
const emit = defineEmits<{ startCoding: []; hint: []; reveal: [] }>()

type Tab = 'description' | 'data' | 'hints' | 'solutions'
const TABS: { id: Tab; label: string }[] = [
  { id: 'description', label: 'Description' },
  ...(props.pack.meta.entry.kind === 'query' ? [{ id: 'data' as const, label: 'Data' }] : []),
  { id: 'hints', label: 'Hints' },
  { id: 'solutions', label: 'Solutions' },
]
const tabs = ref<HTMLElement>()
const tab = ref<Tab>('description')
const hintsShown = ref(0)
const solution = ref<'locked' | 'confirming' | 'revealed'>('locked')
const tabEls = ref<HTMLButtonElement[]>([])

const examples = computed(() => props.pack.cases.filter((c) => c.group === 'example'))
/** The page already has the title as its h1; drop a duplicate leading "# Title" from the statement. */
// A query lab's SQL version has its own wording, so nothing tells a SQL learner to call LINQ methods.
const text = computed(() => textFor(props.pack, props.language))
const statement = computed(() => text.value.problem.replace(/^#\s+.*\n+/, ''))
const reference = computed(() => props.pack.references?.[props.language] ?? null)

function select(next: Tab, focus = false) {
  const box = tabs.value?.parentElement
  if (box && box.scrollTop) box.scrollTop = 0
  tab.value = next
  if (focus) void nextTick(() => tabEls.value[TABS.findIndex((t) => t.id === next)]?.focus())
}

// Tabs: arrow keys move between them (WAI-ARIA tabs pattern).
function onTabKey(event: KeyboardEvent, at: number) {
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  if (!step) return
  event.preventDefault()
  select(TABS[(at + step + TABS.length) % TABS.length]!.id, true)
}

function nextHint() {
  hintsShown.value++
  emit('hint')
}

function reveal() {
  solution.value = 'revealed'
  emit('reveal')
}

defineExpose({
  /** "Compare with the reference" after solving: straight to the solution, no confirm step. */
  showSolution() {
    select('solutions')
    reveal()
  },
})
</script>

<template>
  <div ref="tabs" class="problem-tabs" role="tablist" aria-label="Problem">
    <button
      v-for="(t, i) in TABS"
      :id="`ptab-${t.id}`"
      :key="t.id"
      ref="tabEls"
      type="button"
      role="tab"
      :aria-selected="tab === t.id"
      :aria-controls="`ppanel-${t.id}`"
      :tabindex="tab === t.id ? 0 : -1"
      :data-testid="`ptab-${t.id}`"
      @click="select(t.id)"
      @keydown="onTabKey($event, i)"
    >
      <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">
        <path v-if="t.id === 'description'" d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Zm0 0v6h6M8 13h8m-8 4h5" />
        <path v-else-if="t.id === 'data'" d="M3 5a9 3 0 0 0 18 0 9 3 0 0 0-18 0v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0" />
        <path v-else-if="t.id === 'hints'" d="M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9ZM10 22h4" />
        <path v-else d="M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14" />
      </svg>
      {{ t.label }}<template v-if="t.id === 'hints' && hintsShown"><span class="count" aria-hidden="true">{{ hintsShown }}/{{ text.hints.length }}</span><span class="visually-hidden">, {{ hintsShown }} of {{ text.hints.length }} revealed</span></template>
    </button>
  </div>

  <div v-show="tab === 'description'" id="ppanel-description" role="tabpanel" aria-labelledby="ptab-description" class="panel">
    <MarkdownBlock :source="statement" />
    <template v-if="pack.meta.entry.kind === 'query'">
      <div class="example-head">
        <h2>Example result</h2>
        <button type="button" @click="select('data', true)">View tables and examples →</button>
      </div>
      <ResultRows v-if="examples[0]" :model="pack.meta.entry.model" :dto="pack.meta.entry.returns" :rows="examples[0].expected" />
    </template>
    <template v-else-if="pack.meta.entry.kind === 'class'">
      <h2>Examples</h2>
      <div v-for="c in examples" :key="c.id" class="class-example">
        <CallTable :entry="pack.meta.entry" :args="c.args" :expected="c.expected" :language="language" />
      </div>
    </template>
    <template v-else-if="isCodeTested(pack.meta.entry)">
      <h2>Examples</h2>
      <div v-for="c in examples" :key="c.id" class="code-example" data-testid="code-example">
        <pre>{{ c.args[0] }}</pre>
        <p v-if="pack.meta.entry.kind === 'script'">→ <code>{{ JSON.stringify(c.expected) }}</code></p>
        <p v-else-if="c.expected === null">→ a compile error</p>
        <p v-else>→ <code>{{ c.expected }}</code></p>
      </div>
    </template>
    <template v-else>
      <h2>Examples</h2>
      <ul class="examples">
        <li v-for="c in examples" :key="c.id">
          <code>{{ nameIn(language, pack.meta.entry.name) }}({{ c.args.map((a) => JSON.stringify(a)).join(', ') }})</code>
          → <code>{{ JSON.stringify(c.expected) }}</code>
        </li>
      </ul>
    </template>
    <p class="to-code"><button type="button" class="primary" @click="$emit('startCoding')">Start coding →</button></p>
  </div>

  <div v-if="pack.meta.entry.kind === 'query'" v-show="tab === 'data'" id="ppanel-data" role="tabpanel" aria-labelledby="ptab-data" class="panel">
    <QueryData :entry="pack.meta.entry" :examples="examples" :sql="language === 'sql'" />
  </div>

  <div v-show="tab === 'hints'" id="ppanel-hints" role="tabpanel" aria-labelledby="ptab-hints" class="panel">
    <p class="note">Hints come one at a time, gentlest first. Using one adds a "Hint used" tag to this solve. It never changes your score.</p>
    <ol v-if="hintsShown" class="hints" data-testid="hints">
      <li v-for="h in text.hints.slice(0, hintsShown)" :key="h"><MarkdownBlock :source="h" /></li>
    </ol>
    <button v-if="hintsShown < text.hints.length" type="button" data-testid="next-hint" @click="nextHint">
      {{ hintsShown ? 'Show the next hint' : 'Show a hint' }}
    </button>
    <p v-else class="note">That's every hint. The Solutions tab has the full approach.</p>
  </div>

  <div v-show="tab === 'solutions'" id="ppanel-solutions" role="tabpanel" aria-labelledby="ptab-solutions" class="panel">
    <div v-if="solution !== 'revealed'" class="lock" data-testid="solution-lock">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
      <template v-if="solution === 'locked'">
        <h2>The reference solution is hidden</h2>
        <p>It's here when you want to compare, or when you're truly stuck. Try a hint first.</p>
        <button type="button" data-testid="show-solution" @click="solution = 'confirming'">Show the solution</button>
      </template>
      <template v-else>
        <h2>Are you sure?</h2>
        <p>
          <template v-if="solved">You've solved this, so seeing the solution adds no tag.</template>
          <template v-else>Seeing it before you solve adds a "Solution revealed" tag. Your score isn't affected.</template>
        </p>
        <p class="actions">
          <button type="button" class="primary" data-testid="reveal-solution" @click="reveal">Reveal solution</button>
          <button type="button" @click="solution = 'locked'">Not yet</button>
        </p>
      </template>
    </div>
    <template v-else>
      <h2>Reference solution<span class="lang"> in {{ LANGUAGE_NAMES[language] }}</span></h2>
      <ReferenceCode v-if="reference" :source="reference" :language="language" :wrap="wrapLines !== false" :highlight="!!editorReady" />
      <p v-else class="note">There's no reference in {{ LANGUAGE_NAMES[language] }} yet.</p>
      <h2>How it works</h2>
      <MarkdownBlock :source="text.explanation" />
    </template>
  </div>
</template>

<style scoped>
.problem-tabs {
  display: flex;
  align-items: stretch;
  gap: clamp(1rem, 1.6vw, 2rem);
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  padding: 0 var(--panel-pad);
  height: var(--toolbar-height);
  position: sticky;
  top: 0;
  z-index: 1;
}
[role='tab'] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  border: 0;
  border-bottom: 3px solid transparent;
  border-radius: 0;
  background: none;
  padding: 0.2rem 0 0;
  margin-bottom: -1px;
  color: var(--muted);
  font-size: 0.96rem;
  font-weight: 560;
}
[role='tab']:hover:not(:disabled),
[role='tab'][aria-selected='true'] {
  color: var(--accent);
  border-bottom-color: var(--accent-bright);
}
.example-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.4rem;
  flex-wrap: wrap;
  margin: 1.2rem 0 0.6rem;
}
.example-head h2 {
  margin: 0;
}
.example-head button {
  color: var(--accent);
  font-size: 0.9rem;
  border-color: transparent;
  padding: 0.2rem;
}
.example-head button:hover {
  text-decoration: underline;
}
.panel {
  padding: var(--panel-pad);
  line-height: 1.65;
  overflow-wrap: anywhere;
}
.examples {
  display: grid;
  gap: 0.55rem;
  padding: 0;
  list-style: none;
}
.examples li {
  padding: 0.7rem 0.9rem;
  background: var(--bg);
  border-radius: var(--radius);
  font-size: 0.9rem;
}
.examples code:last-child {
  color: var(--accent);
  font-weight: 620;
}
@container (max-width: 33rem) {
  .problem-tabs {
    justify-content: space-around;
    gap: 0.4rem;
    padding-inline: 0.55rem;
  }
  [role='tab'] {
    font-size: 0.88rem;
    gap: 0.25rem;
  }
}
@container (max-width: 29rem) {
  .problem-tabs .glyph {
    display: none;
  }
}
@container (max-width: 21rem) {
  .problem-tabs {
    padding-inline: 0.25rem;
    gap: 0.25rem;
  }
  [role='tab'] {
    font-size: 0.8rem;
  }
  .problem-tabs .count {
    display: none;
  }
}
.count {
  margin-left: 0.35rem;
  font-size: 0.75rem;
  color: var(--muted);
}
h2 {
  font-size: 1.05rem;
  letter-spacing: -0.01em;
}
.lang {
  color: var(--muted);
  font-weight: 500;
}
.examples code {
  overflow-wrap: anywhere;
}
.class-example, .code-example {
  margin-bottom: 0.75rem;
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 6px;
}
.code-example pre {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 0.88rem;
}
.code-example p {
  margin: 0.4rem 0 0;
}
.note {
  color: var(--muted);
  font-size: 0.9rem;
}
.hints li {
  margin-bottom: 0.5rem;
}
.lock {
  display: grid;
  justify-items: start;
  gap: 0.25rem;
  padding: 1.25rem;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-lg);
  background: var(--surface);
}
.lock svg {
  width: 1.5rem;
  height: 1.5rem;
  fill: none;
  stroke: var(--muted);
  stroke-width: 2;
  stroke-linecap: round;
}
.lock h2,
.lock p {
  margin: 0.25rem 0;
}
.actions {
  display: flex;
  gap: 0.5rem;
}
.to-code {
  display: none;
}
@media (max-width: 900px) {
  .to-code {
    display: block;
  }
}
.primary {
  background: var(--accent);
  color: var(--bg);
  border-color: var(--accent);
}
</style>
