<script setup lang="ts">
import { computed, ref } from 'vue'
import type { QueryEntry, TestCase } from '@practice/judge'
import DatasetTables from './DatasetTables.vue'
import ResultRows from './ResultRows.vue'
import SchemaDiagram from './SchemaDiagram.vue'

/** A query lab's model and its example datasets, so the learner can see what there is to query. */
const props = defineProps<{ entry: QueryEntry; examples: TestCase[]; sql?: boolean }>()
const picked = ref(0)
const example = computed(() => props.examples[picked.value])
const label = (id: string) => id.replaceAll('-', ' ')
</script>

<template>
  <h2>The data</h2>
  <SchemaDiagram :model="entry.model" :returns="entry.returns" :sql="sql" />

  <h2>Examples</h2>
  <div v-if="examples.length > 1" class="picker" role="tablist" aria-label="Example datasets">
    <button
      v-for="(c, i) in examples"
      :key="c.id"
      type="button"
      role="tab"
      :aria-selected="i === picked"
      :data-testid="`example-${c.id}`"
      @click="picked = i"
    >
      {{ i + 1 }}. {{ label(c.id) }}
    </button>
  </div>
  <div v-if="example" class="example" role="tabpanel">
    <DatasetTables :model="entry.model" :dataset="example.args[0]" />
    <p class="arrow">Your query should return</p>
    <ResultRows :model="entry.model" :dto="entry.returns" :rows="example.expected" />
  </div>
</template>

<style scoped>
h2 {
  font-size: 1.05rem;
}
.picker {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 0.6rem;
}
.picker button {
  border-radius: 999px;
  font-size: 0.85rem;
}
.picker button[aria-selected='true'] {
  border-color: var(--accent);
  color: var(--accent);
  font-weight: 600;
}
.arrow {
  margin: 0.8rem 0 0.4rem;
  font-weight: 600;
}
.arrow::before {
  content: '↓ ';
  color: var(--accent);
}
</style>
