<script setup lang="ts">
import { shallowRef, watchEffect } from 'vue'
import type { Language } from '@practice/judge'

const props = defineProps<{ source: string; language: Language; wrap: boolean; highlight: boolean }>()
const tokens = shallowRef<{ text: string; kind: string }[]>([])

// Use the editor's existing tokeniser on desktop. Keep the text selectable and
// escaped by Vue, with no second editor or extra download for touch devices.
watchEffect(async (onCleanup) => {
  const { source, language, highlight } = props
  tokens.value = []
  if (!highlight) return
  let active = true
  onCleanup(() => { active = false })
  const { monaco } = await import('../editor/monaco.ts')
  if (!active) return
  const lines = source.split(/\r?\n/)
  const parts: typeof tokens.value = []
  for (const [line, row] of monaco.editor.tokenize(source, language).entries()) {
    if (line) parts.push({ text: '\n', kind: '' })
    for (const [i, token] of row.entries()) {
      const text = lines[line]!.slice(token.offset, row[i + 1]?.offset)
      parts.push({ text, kind: token.type.split('.')[0] ?? '' })
    }
  }
  tokens.value = parts
})
</script>

<template>
  <pre class="reference" :class="{ wrap }" data-testid="reference" tabindex="0"><code><template v-if="tokens.length"><span v-for="(token, i) in tokens" :key="i" :class="token.kind">{{ token.text }}</span></template><template v-else>{{ source }}</template></code></pre>
</template>

<style scoped>
.reference {
  margin: 0;
  padding: 0.9rem 1rem;
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  font-size: 0.92rem;
  line-height: 1.55;
  tab-size: 4;
}
.wrap {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.keyword { color: #9340b1; }
.type { color: #0b6fbf; }
.number { color: #0b7d6c; }
.string { color: #ab4d1b; }
.comment { color: var(--muted); font-style: italic; }
[data-theme='dark'] .keyword { color: #cb9cff; }
[data-theme='dark'] .type { color: #8bc6ff; }
[data-theme='dark'] .number { color: #74d7ca; }
[data-theme='dark'] .string { color: #ffc095; }
</style>
