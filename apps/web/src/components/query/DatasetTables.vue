<script setup lang="ts">
import { computed } from 'vue'
import { jsonKey, queryModel, type QueryModelId } from '@practice/judge'
import RowsTable from './RowsTable.vue'

/** A query lab's dataset, one table per DbSet, in the model's order. */
const props = defineProps<{ model: QueryModelId; dataset: unknown }>()

const tables = computed(() =>
  queryModel(props.model).schema.tables.map((t) => ({
    caption: `db.${t.set}`,
    columns: t.columns.map((c) => ({ name: c.name, key: jsonKey(c.name), enum: !!c.values })),
    rows: ((props.dataset as Record<string, unknown> | null)?.[jsonKey(t.set)] ?? []) as Record<string, unknown>[],
  })),
)
</script>

<template>
  <div class="dataset">
    <RowsTable v-for="t in tables" :key="t.caption" :caption="t.caption" :columns="t.columns" :rows="t.rows" />
  </div>
</template>

<style scoped>
.dataset {
  display: grid;
  gap: 0.6rem;
}
</style>
