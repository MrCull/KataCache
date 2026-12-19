<script setup lang="ts">
// Phone fallback: Monaco doesn't support mobile browsers. Running tests and
// drafts still work; completion is desktop-only.
import { ref } from 'vue'
import type { Language } from '@practice/judge'
import { LANGUAGE_TRAITS } from '../content/languages.ts'
import { csharpReturnChain, opensBlock } from './indent.ts'
import { toggleLineComment } from './comment.ts'

const props = defineProps<{ value: string; language: Language; zoom: number }>()
const emit = defineEmits<{ change: [value: string]; run: [] }>()
const area = ref<HTMLTextAreaElement>()

function onKey(event: KeyboardEvent) {
  // Ctrl/Cmd+Enter runs the tests; with Shift too, as the old Submit shortcut did.
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    emit('run')
  }
  // Ctrl/Cmd+/ comments or uncomments the selected lines, as in most editors.
  if (event.key === '/' && (event.ctrlKey || event.metaKey) && !event.altKey) {
    event.preventDefault()
    toggleComment()
  }
}

function toggleComment() {
  const el = area.value
  if (!el) return
  const next = toggleLineComment(el.value, el.selectionStart, el.selectionEnd, LANGUAGE_TRAITS[props.language].lineComment)
  el.value = next.text
  el.setSelectionRange(next.start, next.end)
  emit('change', next.text)
}

// Mobile keyboards can send beforeinput without a corresponding keydown.
function newline(event: InputEvent) {
  const el = area.value
  if (!el || event.inputType !== 'insertLineBreak' || !event.cancelable || event.isComposing) return
  const line = el.value.slice(0, el.selectionStart).split('\n').pop()!
  const indent = line.match(/^\s*/)?.[0] ?? ''
  const chain = props.language === 'csharp' && csharpReturnChain.beforeText.test(line)
    && csharpReturnChain.afterText.test(el.value.slice(el.selectionEnd))
  const extra = chain || opensBlock(props.language).test(line) ? ' '.repeat(LANGUAGE_TRAITS[props.language].indent) : ''
  if (!indent && !extra) return
  event.preventDefault()
  el.setRangeText('\n' + indent + extra, el.selectionStart, el.selectionEnd, 'end')
  emit('change', el.value)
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
  toggleComment() {
    toggleComment()
    area.value?.focus()
  },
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
      :style="{ fontSize: zoom / 100 + 'rem', tabSize: LANGUAGE_TRAITS[language].indent }"
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      data-testid="plain-editor"
      @input="emit('change', ($event.target as HTMLTextAreaElement).value)"
      @beforeinput="newline"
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
}
</style>
