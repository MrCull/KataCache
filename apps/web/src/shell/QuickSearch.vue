<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { loadIndex, search, type IndexEntry } from '../content/catalogue.ts'
import { LANGUAGE_NAMES } from '../content/languages.ts'
import { getSetting } from '../storage/db.ts'
import { track } from '../analytics.ts'
import { LANGUAGES, type Language } from '@practice/judge'

/** Ctrl+K (⌘K on a Mac) opens quick search from anywhere, including the editor. */
const router = useRouter()
const route = useRoute()
const dialog = ref<HTMLDialogElement>()
const input = ref<HTMLInputElement>()
const query = ref('')
const active = ref(0)
const entries = shallowRef<IndexEntry[]>([])
const preferred = ref<Language>('javascript')
const results = computed(() => {
  const ranked = search(entries.value, query.value)
  // Preserve the title / alias / topic ranking within each language group.
  const here = ranked.filter((e) => e.languages.includes(preferred.value))
  const other = ranked.filter((e) => !e.languages.includes(preferred.value))
  return [...here, ...other].slice(0, 8)
})
const destination = (entry: IndexEntry) => entry.languages.includes(preferred.value) ? preferred.value : entry.languages[0]!
watch(active, (i) => document.getElementById(`quick-search-${i}`)?.scrollIntoView?.({ block: 'nearest' }), { flush: 'post' })
let returnFocus: HTMLElement | null = null

async function open() {
  if (dialog.value?.open) return
  returnFocus = document.activeElement as HTMLElement | null
  entries.value = []
  query.value = ''
  active.value = 0
  dialog.value?.showModal()
  await nextTick()
  input.value?.focus()
  const [index, pref] = await Promise.all([loadIndex().catch(() => null), getSetting<string>('preferredLanguage').catch(() => null)])
  const current = route.params.language
  const valid = (value: unknown): value is Language => LANGUAGES.some((language) => language === value)
  preferred.value = valid(current) ? current : valid(pref) ? pref : 'javascript'
  if (index) entries.value = index.challenges
}

function close() {
  dialog.value?.close()
}

/** The dialog closed (Escape, a pick or a click outside): give focus back. */
function closed() {
  returnFocus?.focus()
  returnFocus = null
}

function go(entry: IndexEntry) {
  const language = destination(entry)
  returnFocus = null
  close()
  // Which challenge was picked, never what was typed.
  track('search_select', { challenge_id: entry.id, language })
  void router.push(`/solve/${entry.id}/${language}`)
}

function onKey(event: KeyboardEvent) {
  // A native search field otherwise consumes the first Escape to clear the text.
  if (event.key === 'Escape' && !event.isComposing) {
    event.preventDefault()
    close()
    return
  }
  const count = results.value.length
  if (event.key === 'ArrowDown' && count) active.value = (active.value + 1) % count
  else if (event.key === 'ArrowUp' && count) active.value = (active.value - 1 + count) % count
  else if (event.key === 'Enter' && results.value[active.value]) go(results.value[active.value]!)
  else return
  event.preventDefault()
}

// Capture phase, so the editor doesn't take Ctrl+K as the start of a chord.
function onGlobalKey(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    event.stopPropagation()
    void open()
  }
}
onMounted(() => window.addEventListener('keydown', onGlobalKey, { capture: true }))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKey, { capture: true }))

defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" class="quick-search" aria-label="Quick search" @close="closed" @click.self="close">
    <div class="box">
      <input
        ref="input"
        v-model="query"
        type="search"
        placeholder="Jump to a challenge…"
        aria-label="Search challenges"
        role="combobox"
        aria-controls="quick-search-results"
        aria-expanded="true"
        :aria-activedescendant="results.length ? `quick-search-${active}` : undefined"
        @input="active = 0"
        @keydown="onKey"
      />
      <ul id="quick-search-results" role="listbox" aria-label="Challenges">
        <li
          v-for="(e, i) in results"
          :id="`quick-search-${i}`"
          :key="e.id"
          role="option"
          :aria-selected="i === active"
          @click="go(e)"
          @mousemove="active = i"
        >
          <span class="title">{{ e.title }}</span>
          <span class="meta">{{ e.difficulty }}</span>
          <span class="language" :class="{ other: !e.languages.includes(preferred) }">
            {{ LANGUAGE_NAMES[destination(e)] }}<template v-if="!e.languages.includes(preferred) && e.languages.length === 1"> only</template>
          </span>
        </li>
        <li v-if="!results.length" class="empty" role="presentation">No challenges match.</li>
      </ul>
    </div>
  </dialog>
</template>

<style scoped>
.quick-search {
  width: min(36rem, calc(100vw - 2rem));
  margin: 12vh auto auto;
  padding: 0;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 30px 80px -30px rgba(10, 10, 30, 0.45);
}
.quick-search::backdrop {
  background: rgba(20, 20, 30, 0.35);
}
input {
  width: 100%;
  padding: 1rem 1.1rem;
  border: 0;
  border-bottom: 1px solid var(--border);
  border-radius: 0;
  background: transparent;
  font-size: 1.05rem;
}
input:focus-visible {
  outline: none;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0.4rem;
  max-height: 22rem;
  overflow: auto;
}
li {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 0.75rem;
  border-radius: var(--radius);
  cursor: pointer;
}
.title {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.language {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
  white-space: nowrap;
}
.other {
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid currentColor;
  border-radius: 6px;
  padding: 0.08rem 0.4rem;
}
@media (max-width: 26rem) {
  .meta { display: none; }
}
li[aria-selected='true'] {
  background: var(--accent-soft);
}
.meta,
.empty {
  color: var(--muted);
  font-size: 0.85rem;
  text-transform: capitalize;
}
</style>
