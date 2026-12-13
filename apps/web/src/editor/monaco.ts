/**
 * Monaco, loaded only when a workspace opens. Self-hosted workers, only the
 * editor features, the JS/TS language service and C# syntax highlighting.
 */
import * as monaco from 'monaco-editor/editor/editor.api'
import 'monaco-editor/features/register.all'
import 'monaco-editor/languages/definitions/csharp/register'
import 'monaco-editor/languages/definitions/javascript/register'
import 'monaco-editor/languages/definitions/typescript/register'
import {
  ModuleKind,
  ScriptTarget,
  getJavaScriptWorker,
  getTypeScriptWorker,
  javascriptDefaults,
  typescriptDefaults,
} from 'monaco-editor/languages/features/typescript/register'
import { usingEdit, usingForWord } from '@practice/judge'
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
  const libs = declarations ? [{ content: declarations, filePath: 'file:///helpers.d.ts' }] : []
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

export function themeFor(): string {
  if (document.documentElement.dataset.theme === 'high-contrast') return 'hc-black'
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'vs-dark' : 'vs'
}
