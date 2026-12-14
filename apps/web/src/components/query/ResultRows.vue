<script setup lang="ts">
import { computed } from 'vue'
import { jsonKey, queryDtoColumns, type QueryModelId } from '@practice/judge'
import RowsTable from './RowsTable.vue'

/** A query lab's result rows (expected or actual) as a table of the DTO's columns. */
const props = defineProps<{ model: QueryModelId; dto: string; rows: unknown }>()
const columns = computed(() => queryDtoColumns(props.model, props.dto).map((c) => ({ name: c.name, key: jsonKey(c.name) })))
const list = computed(() => (Array.isArray(props.rows) ? (props.rows as Record<string, unknown>[]) : []))
</script>

<template>
  <RowsTable :columns="columns" :rows="list" />
</template>
