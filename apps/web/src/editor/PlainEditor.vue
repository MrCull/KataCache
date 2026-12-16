<script setup lang="ts">
// Phone fallback: Monaco doesn't support mobile browsers. Running tests and
// drafts still work; completion is desktop-only.
import { ref } from 'vue'

const props = defineProps<{ value: string; language: string }>()
const emit = defineEmits<{ change: [value: string]; run: [] }>()
const area = ref<HTMLTextAreaElement>()

function onKey(event: KeyboardEvent) {
  // Ctrl/Cmd+Enter runs the tests; with Shift too, as the old Submit shortcut did.
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    emit('run')
  }
}

defineExpose({
  revealLine(line: number) {
    const el = area.value
    if (!el) return
    const offset = el.value.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0)
    el.focus()
    el.setSelectionRange(offset, offset)
  },
  focus: () => area.value?.focus(),
  insertText(offset: number, text: string) {
    emit('change', props.value.slice(0, offset) + text + props.value.slice(offset))
  },
})
</script>

<template>
  <label class="plain-editor">
    <span class="visually-hidden">Code editor ({{ language }})</span>
    <textarea
      ref="area"
      :value="value"
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      data-testid="plain-editor"
      @input="emit('change', ($event.target as HTMLTextAreaElement).value)"
      @keydown="onKey"
    ></textarea>
  </label>
</template>

<style scoped>
.plain-editor textarea {
  width: 100%;
  min-height: 18rem;
  font: 16px/1.5 var(--mono);
  display: block;
  padding: 0.75rem;
  border: 1px solid var(--border);
  border-radius: 0;
  background: var(--surface);
  color: var(--text);
  tab-size: 2;
}
</style>
