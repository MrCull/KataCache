import ts from 'typescript'

/**
 * Strictly type-checks a single learner/reference TypeScript module and emits
 * JavaScript. No DOM or Node types: the runner has neither.
 */
export const COMPILER_OPTIONS: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2023,
  module: ts.ModuleKind.ESNext,
  lib: ['lib.es2023.d.ts'],
  types: [],
  strict: true,
  noImplicitReturns: true,
  noFallthroughCasesInSwitch: true,
  skipLibCheck: true,
  isolatedModules: true,
}

export function compileTypeScript(source: string): { js: string | null; diagnostics: string[] } {
  const fileName = '/solution.ts'
  const host = ts.createCompilerHost(COMPILER_OPTIONS)
  const readFile = host.readFile.bind(host)
  const getSourceFile = host.getSourceFile.bind(host)
  host.readFile = (f) => (f === fileName ? source : readFile(f))
  host.fileExists = (f) => f === fileName || ts.sys.fileExists(f)
  host.getSourceFile = (f, lang, ...rest) =>
    f === fileName ? ts.createSourceFile(f, source, lang, true) : getSourceFile(f, lang, ...rest)
  let js: string | null = null
  host.writeFile = (name, text) => {
    if (name.endsWith('.js')) js = text
  }
  const program = ts.createProgram([fileName], COMPILER_OPTIONS, host)
  const diagnostics = ts.getPreEmitDiagnostics(program).map((d) => {
    const text = ts.flattenDiagnosticMessageText(d.messageText, '\n')
    if (d.file && d.start !== undefined) {
      const { line, character } = d.file.getLineAndCharacterOfPosition(d.start)
      return `line ${line + 1}, column ${character + 1}: ${text}`
    }
    return text
  })
  if (diagnostics.length) return { js: null, diagnostics }
  program.emit()
  return { js, diagnostics }
}
