import type { Language } from '@practice/judge'

export const LANGUAGE_NAMES: Record<Language, string> = { csharp: 'C#', javascript: 'JavaScript', typescript: 'TypeScript' }

/** JavaScript first for newcomers (docs/decisions/2026-12-14-javascript-default.md). */
export const LANGUAGE_ORDER: readonly Language[] = ['javascript', 'typescript', 'csharp']
