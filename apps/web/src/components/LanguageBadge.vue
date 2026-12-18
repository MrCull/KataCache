<script setup lang="ts">
import type { Language } from '@practice/judge'

defineProps<{ language: Language }>()
const LABELS: Record<Language, string> = { csharp: 'C#', java: 'Java', javascript: 'JS', python: 'Py', sql: 'SQL', typescript: 'TS' }
</script>

<template>
  <span class="language-badge" :data-l="language" aria-hidden="true">{{ LABELS[language] }}</span>
</template>

<style scoped>
.language-badge {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 1.4rem;
  height: 1.4rem;
  border-radius: 6px;
  font: 700 0.66rem/1 var(--font);
  letter-spacing: -0.02em;
}
[data-l='csharp'] {
  background: #7b3fe4;
  color: #fff;
}
[data-l='javascript'] {
  background: #f7df1e;
  color: #1a1a1a;
}
/* A text label only: Oracle's trademark rules don't allow its logo here. */
[data-l='java'] { background: #b07219; color: #fff; font-size: 0.5rem; letter-spacing: -0.04em; }
[data-l='python'] { background: #285781; color: #ffe26b; }
[data-l='sql'] {
  background: #0f6fa8;
  color: #fff;
  letter-spacing: -0.06em;
}
[data-l='typescript'] {
  background: #3178c6;
  color: #fff;
}
</style>
