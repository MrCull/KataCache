<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SQL_TYPES, queryDtoColumns, queryModel, sqlType, type QueryModelId } from '@practice/judge'

/**
 * The model as a diagram: one card per DbSet with its columns (keys marked) and
 * navigations, a line for each foreign key (1 at the key, a crow's foot at the
 * many end), and the result type the learner's query returns.
 */
/** `sql`: show the tables as SQL learners query them (table names and SQLite types, no navigations). */
const props = defineProps<{ model: QueryModelId; returns: string; sql?: boolean }>()

const model = computed(() => queryModel(props.model))
const dto = computed(() => queryDtoColumns(props.model, props.returns))

const box = ref<HTMLElement>()
const lines = ref<{ d: string; one: { x: number; y: number }; many: { x: number; y: number }; foot: string }[]>([])
const size = ref({ w: 0, h: 0 })

/** Room between lanes, so links that run side by side stay apart. */
const LANE = 7

/** Draws each relation between its two column rows, around the cards however they wrap. Each link gets its own lane. */
function draw() {
  const root = box.value
  if (!root) return
  const origin = root.getBoundingClientRect()
  size.value = { w: origin.width, h: origin.height }
  const at = (set: string, column: string) => root.querySelector<HTMLElement>(`[data-column="${set}.${column}"]`)?.getBoundingClientRect()
  const lanes = model.value.schema.relations.length
  lines.value = model.value.schema.relations.flatMap((r, lane) => {
    const many = at(r.from.set, r.from.column)
    const one = at(r.to.set, r.to.column)
    if (!many || !one) return []
    const y = (b: DOMRect) => b.top + b.height / 2 - origin.top
    const sideBySide = many.left >= one.right || one.left >= many.right
    if (sideBySide) {
      const manyLeft = many.left >= one.right
      const mx = (manyLeft ? many.left : many.right) - origin.left
      const ox = (manyLeft ? one.right : one.left) - origin.left
      const mid = (mx + ox) / 2 + (lane - (lanes - 1) / 2) * LANE
      const dir = manyLeft ? -1 : 1
      return [{
        d: `M ${mx} ${y(many)} H ${mid} V ${y(one)} H ${ox}`,
        one: { x: ox - dir * 8, y: y(one) - 6 },
        many: { x: mx + dir * 9, y: y(many) - 6 },
        foot: `M ${mx + dir * 10} ${y(many)} L ${mx} ${y(many) - 6} M ${mx + dir * 10} ${y(many)} L ${mx} ${y(many) + 6}`,
      }]
    }
    // Stacked (narrow screens): route down the left margin, the first link innermost.
    const x = Math.min(many.left, one.left) - origin.left - 12 - lane * LANE
    const mx = many.left - origin.left
    const ox = one.left - origin.left
    return [{
      d: `M ${mx} ${y(many)} H ${x} V ${y(one)} H ${ox}`,
      one: { x: ox - 9, y: y(one) - 6 },
      many: { x: mx - 10, y: y(many) - 6 },
      foot: `M ${mx - 10} ${y(many)} L ${mx} ${y(many) - 6} M ${mx - 10} ${y(many)} L ${mx} ${y(many) + 6}`,
    }]
  })
}

let observer: ResizeObserver | null = null
onMounted(() => {
  observer = new ResizeObserver(() => draw())
  if (box.value) observer.observe(box.value)
  void nextTick(draw)
})
onBeforeUnmount(() => observer?.disconnect())
watch(() => props.model, () => void nextTick(draw))

const refLabel = (references: string | undefined) => (references ? `→ ${references}` : '')
</script>

<template>
  <figure class="schema" data-testid="schema">
    <div ref="box" class="tables">
      <svg class="links" :viewBox="`0 0 ${size.w} ${size.h}`" :width="size.w" :height="size.h" aria-hidden="true">
        <g v-for="(l, i) in lines" :key="i">
          <path :d="l.d" />
          <path :d="l.foot" />
          <text :x="l.one.x" :y="l.one.y" text-anchor="middle">1</text>
        </g>
      </svg>
      <section v-for="t in model.schema.tables" :key="t.set" class="table" :aria-label="`Table ${t.set}`">
        <header>
          <code class="set">{{ sql ? t.set : `db.${t.set}` }}</code>
          <span v-if="!sql" class="entity">{{ t.entity }}</span>
        </header>
        <ul>
          <li v-for="c in t.columns" :key="c.name" :data-column="`${t.set}.${c.name}`">
            <span class="key" :class="c.key" :title="c.key === 'primary' ? 'Primary key' : c.key === 'foreign' ? `Foreign key ${refLabel(c.references)}` : undefined">
              {{ c.key === 'primary' ? 'PK' : c.key === 'foreign' ? 'FK' : '' }}
            </span>
            <code class="name">{{ c.name }}</code>
            <code class="type">{{ sql ? sqlType(c) : c.type }}</code>
            <span v-if="c.values" class="values">{{ c.values.join(' · ') }}</span>
          </li>
          <li v-for="n in sql ? [] : t.navigations" :key="n.name" class="nav" :title="`Navigation property: follow it in a query, e.g. ${t.entity.toLowerCase()}.${n.name}`">
            <span class="key">↪</span>
            <code class="name">{{ n.name }}</code>
            <code class="type">{{ n.type }}</code>
          </li>
        </ul>
      </section>
    </div>
    <figcaption>
      <span v-for="r in model.schema.relations" :key="`${r.from.set}.${r.from.column}`">
        Each row in <code>{{ r.to.set }}</code> has many in <code>{{ r.from.set }}</code>, joined on
        <code>{{ r.from.set }}.{{ r.from.column }} = {{ r.to.set }}.{{ r.to.column }}</code>.
      </span>
    </figcaption>
    <p v-if="sql" class="returns">
      Your query returns these columns, in this order:
      <code v-for="c in dto" :key="c.name" class="field">{{ c.name }} {{ SQL_TYPES[c.type] }}</code>
    </p>
    <p v-else class="returns">
      Your method returns <code>IQueryable&lt;{{ returns }}&gt;</code>:
      <code v-for="c in dto" :key="c.name" class="field">{{ c.type }} {{ c.name }}</code>
    </p>
  </figure>
</template>

<style scoped>
.schema {
  margin: 0;
  max-width: 49rem;
}
.tables {
  position: relative;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 1rem 3rem;
  padding-left: 2rem;
}
.links {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: visible;
}
.links path {
  fill: none;
  stroke: var(--accent);
  stroke-width: 1.5;
}
.links text {
  fill: var(--accent);
  font: 600 0.7rem var(--font);
}
.table {
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: calc(var(--radius) + 2px);
  background: var(--surface);
  position: relative;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.15rem 0.5rem;
  padding: 0.4rem 0.6rem;
  border-bottom: 1px solid var(--border);
  background: var(--accent-soft);
  border-radius: calc(var(--radius) + 2px) calc(var(--radius) + 2px) 0 0;
}
.set {
  color: var(--accent);
  font-weight: 600;
}
.entity {
  color: var(--muted);
  font-size: 0.8rem;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0.25rem 0;
}
li {
  display: grid;
  grid-template-columns: 1.8rem auto 1fr;
  align-items: baseline;
  column-gap: 0.4rem;
  padding: 0.15rem 0.6rem 0.15rem 0.3rem;
  font-size: 0.85rem;
}
.values {
  grid-column: 2 / -1;
  color: var(--muted);
  font-size: 0.75rem;
}
.key {
  font: 600 0.65rem var(--font);
  color: var(--muted);
  text-align: center;
}
.key.primary,
.key.foreign {
  color: var(--accent);
  border: 1px solid currentColor;
  border-radius: 3px;
  padding: 0 0.15rem;
}
.type {
  color: var(--muted);
  overflow-wrap: anywhere;
  text-align: right;
}
.nav {
  border-top: 1px dashed var(--border);
  margin-top: 0.2rem;
  padding-top: 0.3rem;
}
.nav .name {
  font-style: italic;
}
figcaption,
.returns {
  color: var(--muted);
  font-size: 0.85rem;
  margin-top: 0.6rem;
}
.field {
  white-space: nowrap;
  display: inline-block;
  margin: 0.15rem 0 0 0.4rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 0 0.45rem;
  color: var(--text);
}
</style>
