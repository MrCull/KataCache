/**
 * Runs learners' Python on Pyodide (CPython compiled to WebAssembly). Shared by
 * the runner's Python worker and `challenge:check`, so references are checked
 * on the engine learners use. See prelude.ts for the Python side.
 */
import type { PyodideInterface } from 'pyodide'
import { PRELUDE } from './prelude.ts'

export type PythonCodec = 'json' | 'list' | 'tree'

export type PythonCase = {
  /** The function's name as the challenge spells it (camelCase); Python calls it in snake_case. For a class, its name. */
  entry: string
  codecs: { params: PythonCodec[]; returns: PythonCodec }
  /** Class challenges: the methods whose results are ignored. */
  classEntry?: { voidMethods: string[] }
  args: unknown[]
}

export type PythonOutcome =
  | { outcome: 'returned'; value: unknown; stdout: string; lines: number }
  | { outcome: 'threw'; error: string; stdout: string; lines: number }
  | { outcome: 'timeout'; stdout: string; lines: number }
  | { outcome: 'memory'; stdout: string; lines: number }

export type PythonDiagnostic = { line: number; column: number; message: string }

/** An interpreter with the prelude installed, ready to compile and run learner code. */
export class PythonRunner {
  private readonly py: PyodideInterface
  private constructor(py: PyodideInterface) {
    this.py = py
  }

  static create(py: PyodideInterface): PythonRunner {
    py.runPython(PRELUDE)
    return new PythonRunner(py)
  }

  /** Compiles the learner's source. Null when it compiled, otherwise where the syntax error is. */
  compile(source: string): PythonDiagnostic | null {
    const compile = this.py.globals.get('_kata_compile') as (source: string) => string
    return JSON.parse(compile(source)) as PythonDiagnostic | null
  }

  /** Runs one case of the last compiled source, stopping it once `secondsLeft` have passed. */
  run(testCase: PythonCase, secondsLeft: number, outputBytes: number): PythonOutcome {
    const run = this.py.globals.get('_kata_run_case') as (request: string, seconds: number, limit: number) => string
    return JSON.parse(run(JSON.stringify(testCase), secondsLeft, outputBytes)) as PythonOutcome
  }
}
