/**
 * C# IntelliSense for Monaco: live diagnostics (squiggles) and completion,
 * computed by Roslyn in a worker on the app origin (see cs-analysis.worker.ts).
 */
import { parseAnalysisCompletions, parseAnalysisDiagnostics, type AnalysisCompletionKind } from '@practice/contracts'
import { csharpSolution } from '@practice/judge'
import type { AnalysisReply, AnalysisRequest } from './cs-analysis.worker.ts'
import type { monaco as Monaco } from './monaco.ts'

type Api = typeof Monaco

const DIAGNOSTICS_DELAY_MS = 400
const OWNER = 'csharp-analysis'

let worker: Worker | null = null
let nextId = 0
const pending = new Map<number, (reply: AnalysisReply) => void>()

type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never

function analyse(request: WithoutId<AnalysisRequest>): Promise<AnalysisReply> {
  if (!worker) {
    worker = new Worker(new URL('./cs-analysis.worker.ts', import.meta.url), { type: 'module', name: 'cs-analysis' })
    worker.onmessage = (e: MessageEvent<AnalysisReply>) => {
      pending.get(e.data.id)?.(e.data)
      pending.delete(e.data.id)
    }
  }
  const id = nextId++
  return new Promise((resolve) => {
    pending.set(id, resolve)
    worker!.postMessage({ ...request, id } as AnalysisRequest)
  })
}

/** Each C# model knows the harness for its challenge, so analysis sees the same program the runner compiles. */
const harnesses = new Map<string, CSharpProgram>()

/** The generated harness, and whether it compiles against EF Core (query labs). */
export type CSharpProgram = { harness: string; efCore: boolean }

function request(model: Monaco.editor.ITextModel) {
  const wrapped = csharpSolution(model.getValue())
  const program = harnesses.get(model.uri.toString()) ?? { harness: '', efCore: false }
  return { ...program, source: wrapped.text, lineOffset: wrapped.lineOffset }
}

const KINDS: Record<AnalysisCompletionKind, keyof typeof Monaco.languages.CompletionItemKind> = {
  method: 'Method',
  property: 'Property',
  constant: 'Constant',
  enumMember: 'EnumMember',
  field: 'Field',
  event: 'Event',
  variable: 'Variable',
  module: 'Module',
  interface: 'Interface',
  enum: 'Enum',
  struct: 'Struct',
  class: 'Class',
  typeParameter: 'TypeParameter',
  keyword: 'Keyword',
  text: 'Text',
}

let providerRegistered = false
function registerCompletion(monaco: Api) {
  if (providerRegistered) return
  providerRegistered = true
  monaco.languages.registerCompletionItemProvider('csharp', {
    triggerCharacters: ['.'],
    async provideCompletionItems(model, position) {
      if (!harnesses.has(model.uri.toString())) return { suggestions: [] }
      const reply = await analyse({ kind: 'complete', ...request(model), line: position.lineNumber, column: position.column })
      const items = reply.ok ? parseAnalysisCompletions(reply.result) : null
      if (!items) return { suggestions: [] }
      const word = model.getWordUntilPosition(position)
      const range = new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn)
      const suggestions = items.map((c) => ({
        label: c.label,
        kind: monaco.languages.CompletionItemKind[KINDS[c.kind]],
        detail: c.detail,
        insertText: c.label,
        commitCharacters: ['method', 'property', 'field', 'class', 'module'].includes(c.kind) ? ['.', ' '] : [],
        range,
      }))
      return { suggestions }
    },
  })
}

/**
 * Starts live C# analysis for a model. `onFirstResult` fires once the first
 * check has answered (or failed), i.e. once .NET has finished loading.
 * Returns a function that stops it.
 */
export function attachCSharp(monaco: Api, model: Monaco.editor.ITextModel, program: CSharpProgram, onFirstResult?: () => void): () => void {
  registerCompletion(monaco)
  const key = model.uri.toString()
  harnesses.set(key, program)
  let timer: number | undefined
  let disposed = false

  async function check() {
    const version = model.getVersionId()
    const reply = await analyse({ kind: 'diagnostics', ...request(model) })
    if (disposed || model.isDisposed() || model.getVersionId() !== version) return
    const diagnostics = reply.ok ? parseAnalysisDiagnostics(reply.result) : null
    if (!diagnostics) return
    const lines = model.getLineCount()
    const clamp = (line: number) => Math.min(Math.max(line, 1), lines)
    monaco.editor.setModelMarkers(
      model,
      OWNER,
      diagnostics.map((d) => ({
        startLineNumber: clamp(d.line),
        startColumn: d.column,
        endLineNumber: clamp(d.endLine),
        endColumn: Math.max(d.endColumn, d.column + 1),
        message: d.message,
        severity: d.severity === 'error' ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
      })),
    )
  }

  const subscription = model.onDidChangeContent(() => {
    clearTimeout(timer)
    timer = window.setTimeout(check, DIAGNOSTICS_DELAY_MS)
  })
  void check().finally(() => onFirstResult?.()) // also warms .NET and Roslyn as the editor opens
  return () => {
    disposed = true
    clearTimeout(timer)
    subscription.dispose()
    harnesses.delete(key)
    if (!model.isDisposed()) monaco.editor.setModelMarkers(model, OWNER, [])
  }
}
