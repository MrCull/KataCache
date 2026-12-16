<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { Language } from '@practice/judge'
import type { ChallengePack } from '../content/catalogue.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import MarkdownBlock from './MarkdownBlock.vue'
import CallTable from './CallTable.vue'
import QueryData from './query/QueryData.vue'

/**
 * The statement side of the solve page: Description, Hints and Solutions tabs.
 * Key it on challenge and language, so hints and the solution start hidden each time.
 * Using help never costs points; it tags the solve (docs/decisions/2026-12-14-visual-design.md).
 */
const props = defineProps<{ pack: ChallengePack; language: Language; solved: boolean }>()
const emit = defineEmits<{ startCoding: []; hint: []; reveal: [] }>()

type Tab = 'description' | 'hints' | 'solutions'
const TABS: { id: Tab; label: string }[] = [
  { id: 'description', label: 'Description' },
  { id: 'hints', label: 'Hints' },
  { id: 'solutions', label: 'Solutions' },
]
const tab = ref<Tab>('description')
const hintsShown = ref(0)
const solution = ref<'locked' | 'confirming' | 'revealed'>('locked')
const tabEls = ref<HTMLButtonElement[]>([])

const examples = computed(() => props.pack.cases.filter((c) => c.group === 'example'))
/** The page already has the title as its h1; drop a duplicate leading "# Title" from the statement. */
const statement = computed(() => props.pack.problem.replace(/^#\s+.*\n+/, ''))
const reference = computed(() => props.pack.references?.[props.language] ?? null)

function select(next: Tab, focus = false) {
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
  <div class="problem-tabs" role="tablist" aria-label="Problem">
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
      {{ t.label }}<template v-if="t.id === 'hints' && hintsShown"><span class="count" aria-hidden="true">{{ hintsShown }}/{{ pack.hints.length }}</span><span class="visually-hidden">, {{ hintsShown }} of {{ pack.hints.length }} revealed</span></template>
    </button>
  </div>

  <div v-show="tab === 'description'" id="ppanel-description" role="tabpanel" aria-labelledby="ptab-description" class="panel">
    <MarkdownBlock :source="statement" />
    <QueryData v-if="pack.meta.entry.kind === 'query'" :entry="pack.meta.entry" :examples="examples" />
    <template v-else-if="pack.meta.entry.kind === 'class'">
      <h2>Examples</h2>
      <div v-for="c in examples" :key="c.id" class="class-example">
        <CallTable :entry="pack.meta.entry" :args="c.args" :expected="c.expected" :csharp="language === 'csharp'" />
      </div>
    </template>
    <template v-else>
      <h2>Examples</h2>
      <ul class="examples">
        <li v-for="c in examples" :key="c.id">
          <code>{{ pack.meta.entry.name }}({{ c.args.map((a) => JSON.stringify(a)).join(', ') }})</code>
          → <code>{{ JSON.stringify(c.expected) }}</code>
        </li>
      </ul>
    </template>
    <p class="to-code"><button type="button" class="primary" @click="$emit('startCoding')">Start coding →</button></p>
  </div>

  <div v-show="tab === 'hints'" id="ppanel-hints" role="tabpanel" aria-labelledby="ptab-hints" class="panel">
    <p class="note">Hints come one at a time, gentlest first. Using one adds a "Hint used" tag to this solve. It never changes your score.</p>
    <ol v-if="hintsShown" class="hints" data-testid="hints">
      <li v-for="h in pack.hints.slice(0, hintsShown)" :key="h"><MarkdownBlock :source="h" /></li>
    </ol>
    <button v-if="hintsShown < pack.hints.length" type="button" data-testid="next-hint" @click="nextHint">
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
      <pre v-if="reference" class="reference" data-testid="reference"><code>{{ reference }}</code></pre>
      <p v-else class="note">There's no reference in {{ LANGUAGE_NAMES[language] }} yet.</p>
      <h2>How it works</h2>
      <MarkdownBlock :source="pack.explanation" />
    </template>
  </div>
</template>

<style scoped>
.problem-tabs {
  display: flex;
  gap: 0.25rem;
  border-bottom: 1px solid var(--border);
  margin-bottom: 0.75rem;
}
[role='tab'] {
  border: 0;
  border-bottom: 2px solid transparent;
  border-radius: 0;
  background: none;
  padding: 0.55rem 0.7rem;
  margin-bottom: -1px;
  color: var(--muted);
}
[role='tab']:hover:not(:disabled) {
  color: var(--text);
}
[role='tab'][aria-selected='true'] {
  color: var(--text);
  border-bottom-color: var(--accent-bright);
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
.class-example {
  margin-bottom: 0.75rem;
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 6px;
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
.reference {
  margin: 0;
  padding: 0.9rem 1rem;
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  font-size: 0.85rem;
  line-height: 1.55;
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
