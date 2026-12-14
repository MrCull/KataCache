<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { DIFFICULTIES, LANGUAGES, type Language } from '@practice/judge'
import { loadIndex, search, type IndexEntry } from '../content/catalogue.ts'
import { allProgress, getSetting, type Progress } from '../storage/db.ts'

const route = useRoute()
const router = useRouter()
const LANGUAGE_NAMES: Record<Language, string> = { csharp: 'C#', javascript: 'JavaScript', typescript: 'TypeScript' }

const entries = shallowRef<IndexEntry[]>([])
const progress = shallowRef<Progress[]>([])
const error = ref<string | null>(null)
const loading = ref(true)
/** JavaScript first (docs/decisions/2026-12-14-javascript-default.md); the last language a learner opened wins after that. */
const preferred = ref<Language>('javascript')

// Search and filters live in the URL so Back and shared links restore them.
const q = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''))
const difficulty = computed(() => (typeof route.query.difficulty === 'string' ? route.query.difficulty : ''))
const lang = computed(() => (typeof route.query.lang === 'string' ? route.query.lang : ''))

function setQuery(key: string, value: string) {
  const query = { ...route.query, [key]: value || undefined }
  void router.replace({ query })
}

const results = computed(() =>
  search(entries.value, q.value).filter(
    (e) => (!difficulty.value || e.difficulty === difficulty.value) && (!lang.value || e.languages.includes(lang.value as Language)),
  ),
)

function status(e: IndexEntry): { text: string; best: number | null } {
  const rows = progress.value.filter((p) => p.challengeId === e.id && p.revision === e.revision)
  if (!rows.length) return { text: 'Not started', best: null }
  const best = Math.max(...rows.map((r) => r.best))
  return { text: best === 100 ? 'Solved' : 'Attempted', best }
}

function linkLanguage(e: IndexEntry): Language {
  const wanted = (lang.value || preferred.value) as Language
  return e.languages.includes(wanted) ? wanted : e.languages[0]!
}

onMounted(async () => {
  try {
    const [index, rows, pref] = await Promise.all([loadIndex(), allProgress(), getSetting<Language>('preferredLanguage')])
    entries.value = index.challenges
    progress.value = rows
    if (pref && (LANGUAGES as readonly string[]).includes(pref)) preferred.value = pref
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <h1>Challenges</h1>
  <div class="filters" role="search">
    <label>
      <span class="visually-hidden">Search challenges</span>
      <input
        type="search"
        placeholder="Search by title, alias or topic"
        :value="q"
        data-testid="catalogue-search"
        @input="setQuery('q', ($event.target as HTMLInputElement).value)"
      />
    </label>
    <label>
      Language
      <select :value="lang" @change="setQuery('lang', ($event.target as HTMLSelectElement).value)">
        <option value="">Any</option>
        <option v-for="l in LANGUAGES" :key="l" :value="l">{{ LANGUAGE_NAMES[l] }}</option>
      </select>
    </label>
    <label>
      Difficulty
      <select :value="difficulty" @change="setQuery('difficulty', ($event.target as HTMLSelectElement).value)">
        <option value="">Any</option>
        <option v-for="d in DIFFICULTIES" :key="d" :value="d">{{ d[0]!.toUpperCase() + d.slice(1) }}</option>
      </select>
    </label>
  </div>

  <p v-if="loading" role="status">Loading challenges…</p>
  <p v-else-if="error" role="alert">{{ error }}</p>
  <template v-else>
    <p role="status" class="count">{{ results.length }} of {{ entries.length }} challenges</p>
    <div v-if="results.length === 0" class="empty">
      <p>No challenges match these filters.</p>
      <button type="button" @click="router.replace({ query: {} })">Clear filters</button>
    </div>
    <ul v-else class="catalogue" data-testid="catalogue">
      <li v-for="e in results" :key="e.id" class="card">
        <div class="row">
          <RouterLink :to="`/solve/${e.id}/${linkLanguage(e)}`" class="title">{{ e.title }}</RouterLink>
          <span class="badge">{{ e.difficulty }}</span>
          <span class="status" :data-testid="`status-${e.id}`">
            {{ status(e).text }}<template v-if="status(e).best !== null"> · best {{ status(e).best }}</template>
          </span>
        </div>
        <p class="summary">{{ e.summary }}</p>
        <p class="meta">
          <!-- A language filter already says which language every card supports. -->
          <template v-if="!lang">{{ e.languages.map((l) => LANGUAGE_NAMES[l]).join(' / ') }} · </template>{{ e.topics.join(', ') }}
        </p>
      </li>
    </ul>
  </template>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: end;
}
.filters input,
.filters select {
  font: inherit;
  padding: 0.35rem 0.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
}
.filters input {
  min-width: min(22rem, 90vw);
}
.count {
  color: var(--muted);
}
.catalogue {
  list-style: none;
  padding: 0;
  display: grid;
  gap: 0.75rem;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
}
.title {
  font-weight: 600;
  font-size: 1.1rem;
}
.badge {
  text-transform: capitalize;
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 0 0.6rem;
}
.status {
  margin-left: auto;
  color: var(--muted);
}
.summary {
  margin: 0.35rem 0;
}
.meta {
  margin: 0;
  color: var(--muted);
  font-size: 0.9rem;
}
</style>
