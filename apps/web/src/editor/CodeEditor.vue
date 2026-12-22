<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import type { monaco as Monaco } from './monaco.ts'
import { theme } from '../theme.ts'
import type { Language } from '@practice/judge'
import { LANGUAGE_TRAITS } from '../content/languages.ts'

const props = defineProps<{
  modelUri: string
  wrapLines: boolean
  zoom: number
  language: Language
  value: string
  declarations: string
  bannedNamespaces: readonly string[]
  /** C#: the challenge's generated harness, so live analysis sees the program the runner compiles. */
  csharpHarness?: string | undefined
  /** C#: whether the harness compiles against EF Core (query labs). */
  csharpEfCore?: boolean
}>()
const emit = defineEmits<{ change: [value: string]; run: []; ready: [] }>()

const container = ref<HTMLDivElement>()
const loading = ref(true)
const failed = ref(false)
let api: typeof import('./monaco.ts') | null = null
const editor = shallowRef<Monaco.editor.IStandaloneCodeEditor | null>(null)
let model: Monaco.editor.ITextModel | null = null
let applying = false
let detachCSharp: (() => void) | null = null
/** C# only: whether live analysis has loaded (exposed for tests as data-analysis). */
const analysis = ref<'off' | 'loading' | 'ready'>(props.language === 'csharp' && props.csharpHarness ? 'loading' : 'off')

function fontOptions(zoom: number) {
  return { fontSize: Math.round(15 * zoom / 100), lineHeight: Math.round(22 * zoom / 100) }
}

watch(() => props.zoom, (zoom) => editor.value?.updateOptions(fontOptions(zoom)))

onMounted(async () => {
  try {
    api = await import('./monaco.ts')
  } catch {
    failed.value = true
    loading.value = false
    analysis.value = 'off'
    return
  }
  if (!container.value) return
  const { monaco, themeFor, setHelperDeclarations, setBannedNamespaces } = api
  setHelperDeclarations(props.declarations)
  setBannedNamespaces(props.bannedNamespaces)
  const uri = monaco.Uri.parse(props.modelUri)
  model = monaco.editor.getModel(uri) ?? monaco.editor.createModel(props.value, props.language, uri)
  if (model.getValue() !== props.value) model.setValue(props.value)
  // The model already exists when the editor mounts. Set indentation on the model itself.
  model.updateOptions({ tabSize: LANGUAGE_TRAITS[props.language].indent, insertSpaces: true })
  editor.value = monaco.editor.create(container.value!, {
    model,
    theme: themeFor(theme.value),
    fontFamily: "'Geist Mono Variable', ui-monospace, Menlo, Consolas, monospace",
    automaticLayout: true,
    minimap: { enabled: false },
    ...fontOptions(props.zoom),
    padding: { top: 10, bottom: 10 },
    lineNumbersMinChars: 3,
    scrollBeyondLastColumn: 3,
    overviewRulerBorder: false,
    wordWrap: props.wrapLines ? 'on' : 'off',
    wrappingIndent: 'indent',
    autoIndent: 'full',
    formatOnPaste: true,
    // C# suggestions come from Roslyn and Java's from its class library; words from the file would only add noise.
    wordBasedSuggestions: props.language === 'csharp' || props.language === 'java' ? 'off' : 'currentDocument',
    scrollBeyondLastLine: false,
    fixedOverflowWidgets: true,
    ariaLabel: `Code editor, ${props.language}. Press Ctrl+M (or Cmd+Ctrl+M) to let Tab move focus out of the editor.`,
  })
  model.onDidChangeContent(() => {
    if (!applying) emit('change', model!.getValue())
  })
  const { KeyMod, KeyCode } = monaco
  editor.value.addCommand(KeyMod.CtrlCmd | KeyCode.Enter, () => emit('run'))
  editor.value.addCommand(KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.Enter, () => emit('run')) // the old Submit shortcut
  // The built-in TypeScript provider has no commit characters. Limit shortcuts
  // to member access so Space never expands a partially typed local name.
  if (props.language === 'javascript' || props.language === 'typescript') {
    const instance = editor.value
    for (const [key, text] of [[KeyCode.Period, '.'], [KeyCode.Space, ' ']] as const) {
      instance.addCommand(key, () => {
        const at = instance.getPosition()
        if (at && /\.[$\w]+$/.test(model!.getLineContent(at.lineNumber).slice(0, at.column - 1))) {
          instance.trigger('keyboard', 'acceptSelectedSuggestion', {})
        }
        instance.trigger('keyboard', 'type', { text })
      }, 'suggestWidgetVisible && suggestWidgetHasFocusedSuggestion && textInputFocus')
    }
  }
  loading.value = false
  emit('ready')
  if (props.language === 'java') (await import('./java.ts')).registerJava(monaco)
  if (props.language === 'csharp' && props.csharpHarness) {
    const { attachCSharp } = await import('./csharp.ts')
    if (editor.value) detachCSharp = attachCSharp(monaco, model, { harness: props.csharpHarness, efCore: props.csharpEfCore ?? false }, () => (analysis.value = 'ready'))
    else analysis.value = 'off'
  }
})

watch(
  () => props.value,
  (next) => {
    if (model && model.getValue() !== next) {
      applying = true
      model.setValue(next)
      applying = false
    }
  },
)

watch(() => props.wrapLines, (wrap) => editor.value?.updateOptions({ wordWrap: wrap ? 'on' : 'off' }))

// The editor follows the site theme.
watch(theme, (next) => api?.monaco.editor.setTheme(api.themeFor(next)))

onBeforeUnmount(() => {
  detachCSharp?.()
  editor.value?.dispose()
  // Keep the model: switching back restores undo history for this session.
})

defineExpose({
  getModel: () => model,
  compile: async () => {
    if (!api || !model) throw new Error('Editor not ready')
    return api.compileModel(model)
  },
  revealLine(line: number, column = 1) {
    editor.value?.revealLineInCenter(line)
    editor.value?.setPosition({ lineNumber: line, column })
    editor.value?.focus()
  },
  focus: () => editor.value?.focus(),
  /** Comments or uncomments the selected lines, as Ctrl+/ does. */
  toggleComment() {
    editor.value?.focus()
    editor.value?.trigger('comment-button', 'editor.action.commentLine', null)
  },
  /** Inserts text as one undoable edit. */
  insertText(offset: number, text: string) {
    if (!api || !model || !editor.value) return
    const at = model.getPositionAt(offset)
    const range = new api.monaco.Range(at.lineNumber, at.column, at.lineNumber, at.column)
    editor.value.executeEdits('add-using', [{ range, text, forceMoveMarkers: true }])
    editor.value.focus()
  },
})
</script>

<template>
  <div class="code-editor" :data-analysis="analysis">
    <p v-if="loading" class="editor-status" role="status">Loading the editor…</p>
    <p v-if="failed" class="editor-status status-bad" role="alert">The editor failed to load. Check your connection and reload.</p>
    <div ref="container" class="editor-surface" data-testid="code-editor"></div>
  </div>
</template>

<style scoped>
.code-editor {
  position: relative;
  height: 100%;
  min-height: 18rem;
  overflow: hidden;
}
.editor-surface {
  position: absolute;
  inset: 0;
}
.editor-status {
  position: absolute;
  inset: 0;
  margin: 0;
  padding: var(--space);
  z-index: 1;
  background: var(--bg);
}
</style>
