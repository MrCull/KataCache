import type { RunStageMessage } from '@practice/contracts'
import type { RunState, RuntimeLanguage } from './useRun.ts'

export type RunStatus = { text: string; tone: 'ok' | 'bad' | 'busy' | 'plain' }

const stageText: Record<RuntimeLanguage, Partial<Record<RunStageMessage['stage'], string>>> = {
  csharp: {
    runtime: 'Loading C# runtime…',
    references: 'Loading C# libraries…',
    'ef-core': 'Loading EF Core…',
    compiling: 'Compiling C#…',
  },
  python: {
    runtime: 'Loading Python…',
    compiling: 'Checking Python…',
  },
}

/**
 * The one-line verdict beside Run tests, so the outcome of a run is in view
 * without scrolling to Results. Null before the first run.
 */
export function runStatus(state: RunState): RunStatus | null {
  switch (state.kind) {
    case 'idle':
      return null
    case 'preparing':
      return { text: 'Starting runner…', tone: 'busy' }
    case 'compiling':
      return { text: state.stage ? stageText[state.runtime ?? 'csharp'][state.stage] ?? 'Checking code…' : 'Checking code…', tone: 'busy' }
    case 'running':
      return { text: `Running… ${state.done}/${state.total}`, tone: 'busy' }
    case 'cancelled':
      return { text: 'Stopped', tone: 'plain' }
    case 'failed':
      return { text: 'Run failed', tone: 'bad' }
    case 'compile-error': {
      const n = state.diagnostics.length
      return { text: `✗ ${n === 1 ? '1 error' : `${n} errors`}${state.unscored ? ' · Starter not scored' : ''}`, tone: 'bad' }
    }
    case 'complete': {
      const { passed, total, score } = state.result
      const all = passed === total
      const rest = state.unscored ? 'Starter not scored' : `Score ${score}`
      return { text: `${all ? '✓' : '✗'} ${passed}/${total} passed · ${rest}`, tone: all ? 'ok' : 'bad' }
    }
  }
}
