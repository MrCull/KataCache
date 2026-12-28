import ts from 'typescript'
import { typeReport, type TypeCheck, type TypeReport } from '@practice/judge'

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
  const { program, found, output } = compile(source, declarations)
  const diagnostics = found.map(({ line, column, message }) => (line ? `line ${line}, column ${column}: ${message}` : message))
  if (diagnostics.length) return { js: null, diagnostics }
  program.emit()
  return { js: output.js, diagnostics }
}

/** Runs a types challenge's cases, as the app does in Monaco's worker (`checkTypes` in apps/web/src/editor/monaco.ts). */
export function checkTypes(check: TypeCheck): { caseId: string; value: TypeReport }[] {
  const { program, found } = compile(check.source, '')
  const checker = program.getTypeChecker()
  const aliases = new Map(program.getSourceFile('/solution.ts')!.statements.filter(ts.isTypeAliasDeclaration).map((s) => [s.name.getStart(), s]))
  return check.cases.map((at) => {
    const type = checker.typeToString(checker.getTypeAtLocation(aliases.get(at.name)!), undefined, ts.TypeFormatFlags.InTypeAlias | ts.TypeFormatFlags.NoTruncation)
    return { caseId: at.caseId, value: typeReport(at, found, type) }
  })
}

function compile(source: string, declarations: string) {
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
  const output: { js: string | null } = { js: null }
  host.writeFile = (name, text) => {
    if (name.endsWith('.js')) output.js = text
  }
  const program = ts.createProgram([fileName, helpersName], COMPILER_OPTIONS, host)
  const found = ts.getPreEmitDiagnostics(program).map((d) => {
    const message = ts.flattenDiagnosticMessageText(d.messageText, '\n')
    if (!d.file || d.start === undefined) return { line: 0, column: 0, message }
    const { line, character } = d.file.getLineAndCharacterOfPosition(d.start)
    return { line: line + 1, column: character + 1, message }
  })
  return { program, found, output }
}
