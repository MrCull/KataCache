<script setup lang="ts">
import { computed } from 'vue'

/** Rows as a small table: a dataset's table, or a query's expected or actual result. */
const props = defineProps<{
  columns: { name: string; key: string; enum?: boolean }[]
  rows: Record<string, unknown>[]
  caption?: string
}>()
/** Columns whose values are all numbers line up on the right, header included. */
const numeric = computed(() => new Set(props.columns.filter((c) => props.rows.length > 0 && props.rows.every((r) => typeof r[c.key] === 'number')).map((c) => c.key)))
</script>

<template>
  <div class="rows">
    <table>
      <caption v-if="caption">{{ caption }}</caption>
      <thead>
        <tr>
          <th v-for="c in columns" :key="c.key" scope="col" :class="{ num: numeric.has(c.key) }">{{ c.name }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(r, i) in rows" :key="i">
          <td v-for="c in columns" :key="c.key" :class="{ num: numeric.has(c.key) }">
            <span v-if="c.enum" class="chip" :data-value="String(r[c.key])">{{ r[c.key] }}</span>
            <template v-else>{{ r[c.key] }}</template>
          </td>
        </tr>
        <tr v-if="rows.length === 0">
          <td :colspan="columns.length" class="empty">No rows</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.rows {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
table {
  border-collapse: collapse;
  font-family: var(--mono);
  font-size: 0.85rem;
  min-width: 100%;
}
caption {
  text-align: left;
  font-family: var(--font);
  font-weight: 600;
  padding: 0.35rem 0.6rem;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}
th,
td {
  padding: 0.25rem 0.8rem;
  text-align: left;
  white-space: nowrap;
}
td:last-child,
th:last-child {
  width: 100%;
}
th {
  background: var(--bg);
  color: var(--muted);
  font-weight: 500;
  border-bottom: 1px solid var(--border);
}
tbody tr + tr td {
  border-top: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
}
.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.empty {
  color: var(--muted);
  font-family: var(--font);
  font-style: italic;
}
.chip {
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 0 0.45rem;
  font-size: 0.78rem;
}
.chip[data-value='Paid'] {
  color: var(--ok);
  border-color: currentColor;
}
.chip[data-value='Cancelled'] {
  color: var(--bad);
  border-color: currentColor;
}
</style>
