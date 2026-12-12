<script setup lang="ts">
import { computed } from 'vue'
import { LANGUAGES } from '../router.ts'

const props = defineProps<{ id: string; language: string }>()
const supported = computed(() => (LANGUAGES as readonly string[]).includes(props.language))
</script>

<template>
  <h1>Workspace: <code>{{ id }}</code></h1>
  <p v-if="supported" data-testid="solve-language">Language: {{ language }}</p>
  <p v-else role="alert">
    “{{ language }}” isn't a supported language. Try
    <RouterLink v-for="lang in LANGUAGES" :key="lang" :to="`/solve/${id}/${lang}`" class="lang-link">{{ lang }}</RouterLink>.
  </p>
  <p>The editor and runner arrive in the next PR.</p>
</template>

<style scoped>
.lang-link + .lang-link::before {
  content: ' · ';
}
</style>
