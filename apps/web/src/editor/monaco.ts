/**
 * Monaco, loaded only when a workspace opens. Self-hosted workers, only the
 * editor features, the JS/TS language service and C# and SQL syntax highlighting.
 */
import * as monaco from 'monaco-editor/editor/editor.api'
import 'monaco-editor/features/register.all'
import 'monaco-editor/languages/definitions/csharp/register'
import 'monaco-editor/languages/definitions/javascript/register'
import 'monaco-editor/languages/definitions/java/register'
import 'monaco-editor/languages/definitions/python/register'
import 'monaco-editor/languages/definitions/sql/register'
import 'monaco-editor/languages/definitions/typescript/register'
import {
  ModuleKind,
  ScriptTarget,
  getJavaScriptWorker,
  getTypeScriptWorker,
  javascriptDefaults,
  typescriptDefaults,
} from 'monaco-editor/languages/features/typescript/register'
import { csharpReturnChain, opensBlock } from './indent.ts'
import { LANGUAGES, typeReport, usingEdit, usingForWord, type TypeCheck, type TypeReport } from '@practice/judge'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import TsWorker from 'monaco-editor/languages/features/typescript/ts.worker?worker'

/**
 * Monaco passes a worker's `error` event to its unexpected-error handler, which
 * rethrows the raw Event from a timer: an uncaught "[object Event]" that names
 * nothing. WebKit fires that event whenever a refresh or link cancels a worker
 * that is still loading. So handle it first: ignore it while the page is
 * leaving, and otherwise report which worker failed.
 */
let leaving = false
addEventListener('beforeunload', () => (leaving = true))
addEventListener('pageshow', () => (leaving = false))

function reportFailures(worker: Worker, label: string): Worker {
  worker.addEventListener('error', (event) => {
    event.preventDefault()
    event.stopImmediatePropagation()
    if (!leaving) console.error(`Editor worker failed (${label}): ${event.message || 'it did not load'}`)
  })
  return worker
}

self.MonacoEnvironment = {
  getWorker(_id: string, label: string) {
    return reportFailures(label === 'typescript' || label === 'javascript' ? new TsWorker() : new EditorWorker(), label)
  },
}

// No DOM or Node globals: learner code runs in a bare engine.
const shared = {
  target: ScriptTarget.ESNext,
  module: ModuleKind.ESNext,
  lib: ['es2023'],
  allowNonTsExtensions: true,
  noEmitOnError: true,
}
typescriptDefaults.setCompilerOptions({ ...shared, strict: true, noImplicitReturns: true, noFallthroughCasesInSwitch: true })
javascriptDefaults.setCompilerOptions({ ...shared, allowJs: true, checkJs: false })
typescriptDefaults.setDiagnosticsOptions({ noSemanticValidation: false, noSyntaxValidation: false })
javascriptDefaults.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: false })

// The syntax definitions supply bracket pairs but no rules for reindenting
// closing delimiters or continuing a block after an end-of-line comment.
for (const language of LANGUAGES) {
  monaco.languages.setLanguageConfiguration(language, {
    indentationRules: {
      increaseIndentPattern: opensBlock(language),
      decreaseIndentPattern: /^\s*[)}\]]/,
    },
  })
}

monaco.languages.setLanguageConfiguration('csharp', {
  onEnterRules: [{
    ...csharpReturnChain,
    action: { indentAction: monaco.languages.IndentAction.Indent },
  }],
})

export { monaco }

let bannedNamespaces: readonly string[] = []

/** Namespaces the open challenge bans, so the quick fix never offers them. */
export function setBannedNamespaces(banned: readonly string[]) {
  bannedNamespaces = banned
}

// Ctrl+. (or the light bulb) on a known type or LINQ method offers "Add using …".
monaco.languages.registerCodeActionProvider('csharp', {
  provideCodeActions(model, range) {
    const none = { actions: [], dispose() {} }
    const word = model.getWordAtPosition(range.getStartPosition())
    const source = model.getValue()
    const ns = word ? usingForWord(word.word, source, bannedNamespaces) : null
    if (!ns) return none
    const edit = usingEdit(source, ns)
    const at = model.getPositionAt(edit.offset)
    return {
      actions: [
        {
          title: `Add using ${ns};`,
          kind: 'quickfix',
          isPreferred: true,
          edit: {
            edits: [
              {
                resource: model.uri,
                versionId: model.getVersionId(),
                textEdit: { range: new monaco.Range(at.lineNumber, at.column, at.lineNumber, at.column), text: edit.text },
              },
            ],
          },
        },
      ],
      dispose() {},
    }
  },
})

/** Ambient helper classes (ListNode, TreeNode) for the open challenge, in both languages. */
export function setHelperDeclarations(declarations: string) {
  const libs = [
    { content: declarations, filePath: 'file:///helpers.d.ts' },
    { content: "declare const console: Record<'log' | 'info' | 'warn' | 'error' | 'debug', (...values: unknown[]) => void>", filePath: 'file:///console.d.ts' },
  ]
  typescriptDefaults.setExtraLibs(libs)
  javascriptDefaults.setExtraLibs(libs)
}

export type Diagnostic = { line: number; column: number; message: string }

function flatten(message: string | { messageText: string; next?: unknown[] }): string {
  if (typeof message === 'string') return message
  const next = (message.next ?? []) as (string | { messageText: string; next?: unknown[] })[]
  return [message.messageText, ...next.map(flatten)].join(' ')
}

/**
 * Type-checks (TS) or syntax-checks (JS) a model and returns runnable JS.
 * Analysis happens in Monaco's worker on the app origin; nothing executes there.
 */
export async function compileModel(model: monaco.editor.ITextModel): Promise<{ js: string | null; diagnostics: Diagnostic[] }> {
  const isTs = model.getLanguageId() === 'typescript'
  const getWorker = await (isTs ? getTypeScriptWorker() : getJavaScriptWorker())
  const worker = await getWorker(model.uri)
  const uri = model.uri.toString()
  const version = model.getVersionId()
  const raw = [...(await worker.getSyntacticDiagnostics(uri)), ...(isTs ? await worker.getSemanticDiagnostics(uri) : [])]
  const diagnostics = raw
    .filter((d) => d.category === 1) // errors only
    .map((d) => {
      const pos = model.getPositionAt(d.start ?? 0)
      return { line: pos.lineNumber, column: pos.column, message: flatten(d.messageText as never) }
    })
  if (diagnostics.length) return { js: null, diagnostics }
  if (!isTs) return { js: model.getValue(), diagnostics }
  const output = await worker.getEmitOutput(uri)
  if (model.getVersionId() !== version) return compileModel(model) // edited mid-compile
  const js = output.outputFiles.find((f) => f.name.endsWith('.js'))?.text ?? null
  return { js, diagnostics: js ? [] : [{ line: 1, column: 1, message: 'TypeScript produced no output.' }] }
}

let borrowed = 0
/** Monaco sets TypeScript up after the first model that uses it, and refuses until then. An editor has done that long before Run; a borrowed model hasn't. */
async function typeScriptReady() {
  for (let tries = 0; ; tries++) {
    try {
      return await getTypeScriptWorker()
    } catch (error) {
      if (tries >= 300) throw error
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
  }
}

/** A model no editor shows, for one job with the TypeScript worker. */
async function withModel<T>(source: string, job: (model: monaco.editor.ITextModel) => Promise<T>): Promise<T> {
  const model = monaco.editor.createModel(source, 'typescript', monaco.Uri.parse(`file:///check-${++borrowed}.ts`))
  try {
    await typeScriptReady()
    return await job(model)
  } finally {
    model.dispose()
  }
}

/** Compiles TypeScript that isn't in an editor here: the phone's plain editor. */
export function compileTypeScript(source: string, declarations: string) {
  setHelperDeclarations(declarations)
  return withModel(source, compileModel)
}

/** Runs a types challenge's cases: which compile, which are the expected type, and what each one is. */
export function checkTypes(check: TypeCheck): Promise<{ caseId: string; value: TypeReport }[]> {
  return withModel(check.source, async (model) => {
    const worker = await (await getTypeScriptWorker())(model.uri)
    const uri = model.uri.toString()
    const errors = [...(await worker.getSyntacticDiagnostics(uri)), ...(await worker.getSemanticDiagnostics(uri))]
      .filter((d) => d.category === 1)
      .map((d) => ({ line: model.getPositionAt(d.start ?? 0).lineNumber, message: flatten(d.messageText as never) }))
    return Promise.all(check.cases.map(async (at) => {
      const info = (await worker.getQuickInfoAtPosition(uri, at.name)) as { displayParts?: { text: string }[] } | undefined
      return { caseId: at.caseId, value: typeReport(at, errors, info?.displayParts?.map((p) => p.text).join('') ?? '') }
    }))
  })
}

/** Editor themes matching the site's light and dark colours (see styles.css). */
monaco.editor.defineTheme('kc-light', {
  base: 'vs',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: '9340b1' },
    { token: 'type', foreground: '0b6fbf' },
    { token: 'number', foreground: '0b7d6c' },
    { token: 'string', foreground: 'ab4d1b' },
    { token: 'comment', foreground: '6c6c7a', fontStyle: 'italic' },
  ],
  colors: {
    'editor.background': '#ffffff',
    'editorGutter.background': '#ffffff',
    'editorLineNumber.foreground': '#718497',
    'editorLineNumber.activeForeground': '#16161d',
    'editor.lineHighlightBackground': '#f2f9f8',
    'editor.lineHighlightBorder': '#00000000',
    'editorCursor.foreground': '#0f766e',
  },
})
monaco.editor.defineTheme('kc-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: 'ff7a90' },
    { token: 'type', foreground: '6cb6ff' },
    { token: 'number', foreground: '5ed3bf' },
    { token: 'string', foreground: 'f0b46a' },
    { token: 'comment', foreground: '8a8a98', fontStyle: 'italic' },
  ],
  colors: {
    'editor.background': '#141f29',
    'editorGutter.background': '#141f29',
    'editorLineNumber.foreground': '#869bad',
    'editorLineNumber.activeForeground': '#f2f2f6',
    'editor.lineHighlightBackground': '#ffffff0a',
    'editor.lineHighlightBorder': '#00000000',
    'editorCursor.foreground': '#2dd4bf',
  },
})

// The editor measures its font once; measure again when Geist Mono has loaded.
void document.fonts.ready.then(() => monaco.editor.remeasureFonts())

export function themeFor(theme: 'light' | 'dark'): string {
  return theme === 'dark' ? 'kc-dark' : 'kc-light'
}
