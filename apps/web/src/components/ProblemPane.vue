<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ChallengePack } from '../content/catalogue.ts'
import MarkdownBlock from './MarkdownBlock.vue'
import QueryData from './query/QueryData.vue'

/** The statement side of the solve page. Key it on challenge and language, so hints start hidden each time. */
const props = defineProps<{ pack: ChallengePack }>()
defineEmits<{ startCoding: [] }>()

const hintsShown = ref(0)
const examples = computed(() => props.pack.cases.filter((c) => c.group === 'example'))
/** The page already has the title as its h1; drop a duplicate leading "# Title" from the statement. */
const statement = computed(() => props.pack.problem.replace(/^#\s+.*\n+/, ''))
</script>

<template>
  <MarkdownBlock :source="statement" />
  <QueryData v-if="pack.meta.entry.kind === 'query'" :entry="pack.meta.entry" :examples="examples" />
  <h2 v-if="pack.meta.entry.kind !== 'query'">Examples</h2>
  <ul v-if="pack.meta.entry.kind !== 'query'" class="examples">
    <li v-for="c in examples" :key="c.id">
      <code>{{ pack.meta.entry.name }}({{ c.args.map((a) => JSON.stringify(a)).join(', ') }})</code>
      → <code>{{ JSON.stringify(c.expected) }}</code>
    </li>
  </ul>
  <h2>Hints</h2>
  <ol v-if="hintsShown" class="hints">
    <li v-for="h in pack.hints.slice(0, hintsShown)" :key="h"><MarkdownBlock :source="h" /></li>
  </ol>
  <button v-if="hintsShown < pack.hints.length" type="button" @click="hintsShown++">
    {{ hintsShown ? 'Next hint' : 'Show a hint' }}
  </button>
  <p class="to-code"><button type="button" class="primary" @click="$emit('startCoding')">Start coding →</button></p>
  <details class="explanation">
    <summary>Explanation (spoilers)</summary>
    <MarkdownBlock :source="pack.explanation" />
  </details>
</template>

<style scoped>
h2 {
  font-size: 1.05rem;
}
.examples code {
  overflow-wrap: anywhere;
}
.explanation {
  margin-top: 1rem;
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
