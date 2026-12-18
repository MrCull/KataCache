<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { siteConfig } from '../config.ts'
import { loadLicences, type LicenceEntry } from '../content/licences.ts'

/**
 * The open-source software KataCache ships, and its licences
 * (docs/decisions/2026-12-17-sql-python-java.md). The list and the full
 * texts are generated at build time from what the site actually bundles.
 */
const entries = ref<LicenceEntry[] | null>(null)
const error = ref<string | null>(null)
const runsCode = computed(() => entries.value?.filter((e) => e.group === 'runs-code') ?? [])
const site = computed(() => entries.value?.filter((e) => e.group === 'site') ?? [])

onMounted(async () => {
  try {
    entries.value = await loadLicences()
  } catch (e) {
    error.value = (e as Error).message
  }
})
</script>

<template>
  <h1>Open-source licences</h1>
  <p>
    KataCache is built on open-source software. Everything below is served from this site, not from anyone else's,
    so your code and visits go nowhere new. KataCache's own code is MIT-licensed, on
    <a :href="siteConfig.repoUrl" target="_blank" rel="noopener noreferrer">GitHub</a>.
  </p>
  <p><a href="/licences.txt" data-testid="licence-texts">Read every licence in full</a></p>
  <p v-if="error" role="alert" class="status-bad">{{ error }}</p>
  <p v-else-if="!entries" role="status">Loading…</p>
  <template v-else>
    <section aria-labelledby="runs-code">
      <h2 id="runs-code">Runs your code</h2>
      <p>The engines and compilers that run your solutions in your browser.</p>
      <ul class="licences" data-testid="runs-code">
        <li v-for="e in runsCode" :key="`${e.name}@${e.version}`">
          <a :href="e.url" target="_blank" rel="noopener noreferrer">{{ e.name }}</a>
          <span v-if="e.version" class="version">{{ e.version }}</span>
          <span class="licence">{{ e.licence }}</span>
        </li>
      </ul>
    </section>
    <section aria-labelledby="site">
      <h2 id="site">Runs the site</h2>
      <ul class="licences" data-testid="site">
        <li v-for="e in site" :key="`${e.name}@${e.version}`">
          <a :href="e.url" target="_blank" rel="noopener noreferrer">{{ e.name }}</a>
          <span v-if="e.version" class="version">{{ e.version }}</span>
          <span class="licence">{{ e.licence }}</span>
        </li>
      </ul>
    </section>
  </template>
</template>

<style scoped>
.licences {
  padding: 0;
  list-style: none;
}
.licences li {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  padding: 0.35rem 0;
  border-bottom: 1px solid var(--border);
}
.version,
.licence {
  color: var(--muted);
  font-size: 0.9em;
}
.licence {
  margin-left: auto;
}
</style>
