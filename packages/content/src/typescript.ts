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

/** `declarations` are ambient helper classes (ListNode, TreeNode) visible to the solution. */
export function compileTypeScript(source: string, declarations = ''): { js: string | null; diagnostics: string[] } {
  const fileName = '/solution.ts'
  const helpersName = '/helpers.d.ts'
  const host = ts.createCompilerHost(COMPILER_OPTIONS)
  const readFile = host.readFile.bind(host)
  const getSourceFile = host.getSourceFile.bind(host)
  host.readFile = (f) => (f === fileName ? source : f === helpersName ? declarations : readFile(f))
  host.fileExists = (f) => f === fileName || f === helpersName || ts.sys.fileExists(f)
  host.getSourceFile = (f, lang, ...rest) =>
    f === fileName
      ? ts.createSourceFile(f, source, lang, true)
      : f === helpersName
        ? ts.createSourceFile(f, declarations, lang, true)
        : getSourceFile(f, lang, ...rest)
  let js: string | null = null
  host.writeFile = (name, text) => {
    if (name.endsWith('.js')) js = text
  }
  const program = ts.createProgram([fileName, helpersName], COMPILER_OPTIONS, host)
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
