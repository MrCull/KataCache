# 13 December 2026: C# IntelliSense on the app origin

- **Live C# diagnostics and completion** come from Roslyn in a worker on the app origin (`src/dotnet/CSharpAnalysis`, `apps/web/src/editor/cs-analysis.worker.ts`), as the brief asks. It only analyses: it has no emit, load or run path. Completion uses Roslyn's semantic model directly (members after a dot, including LINQ extension methods; names in scope and keywords otherwise) rather than the heavier Roslyn Features/Workspaces completion service.
- **The app's CSP adds `'wasm-unsafe-eval'`** to `script-src` so .NET WebAssembly can start there. It allows compiling WebAssembly only, not JavaScript `eval`. The runner already had it.
- The app now also serves a .NET build (about the same size as the runner's), loaded only when a C# editor opens.
