/// <reference lib="webworker" />
/**
 * C# analysis on the app origin: .NET (WebAssembly) + Roslyn, for live
 * diagnostics and completion in the editor. It only analyses: nothing here
 * emits, loads or runs the learner's code (that happens on the runner site).
 */
declare const self: DedicatedWorkerGlobalScope

type Exports = {
  CSharpAnalysis: {
    AddReference(image: Uint8Array): void
    Diagnostics(harness: string, learner: string, lineOffset: number): string
    Complete(harness: string, learner: string, lineOffset: number, line: number, column: number): string
  }
}

export type AnalysisRequest =
  | { id: number; kind: 'diagnostics'; harness: string; source: string; lineOffset: number }
  | { id: number; kind: 'complete'; harness: string; source: string; lineOffset: number; line: number; column: number }
export type AnalysisReply = { id: number; ok: true; result: unknown } | { id: number; ok: false; error: string }

const base = new URL('/dotnet/', self.location.origin)
let runtime: Promise<Exports> | null = null

async function load(): Promise<Exports> {
  const { dotnet } = (await import(/* @vite-ignore */ new URL('_framework/dotnet.js', base).href)) as {
    dotnet: { create(): Promise<{ getAssemblyExports(name: string): Promise<Exports> }> }
  }
  const exports = await (await dotnet.create()).getAssemblyExports('CSharpAnalysis.dll')
  const names = (await (await fetch(new URL('refs/refs.json', base))).json()) as string[]
  const images = await Promise.all(names.map(async (n) => new Uint8Array(await (await fetch(new URL(`refs/${n}`, base))).arrayBuffer())))
  for (const image of images) exports.CSharpAnalysis.AddReference(image)
  return exports
}

self.onmessage = async (event: MessageEvent<AnalysisRequest>) => {
  const request = event.data
  const reply = (m: AnalysisReply) => self.postMessage(m)
  try {
    const { CSharpAnalysis: api } = await (runtime ??= load())
    const json =
      request.kind === 'diagnostics'
        ? api.Diagnostics(request.harness, request.source, request.lineOffset)
        : api.Complete(request.harness, request.source, request.lineOffset, request.line, request.column)
    reply({ id: request.id, ok: true, result: JSON.parse(json) })
  } catch (e) {
    reply({ id: request.id, ok: false, error: String(e) })
  }
}
