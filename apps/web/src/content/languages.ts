import type { Language } from '@practice/judge'

export const LANGUAGE_NAMES: Record<Language, string> = { csharp: 'C#', javascript: 'JavaScript', python: 'Python', sql: 'SQL', typescript: 'TypeScript' }

/**
 * JavaScript first for newcomers (docs/decisions/2026-12-14-javascript-default.md), then TypeScript,
 * Python and C#. SQL comes before C#, so a query lab opens in SQL for a new visitor
 * (docs/decisions/2026-12-17-sql-python-java.md). No challenge offers both Python and SQL.
 */
export const LANGUAGE_ORDER: readonly Language[] = ['javascript', 'typescript', 'python', 'sql', 'csharp']

/** Where a challenge opens: the preferred language if it offers it, otherwise its first in LANGUAGE_ORDER, so a query lab opens in SQL. */
export function openingLanguage(languages: readonly Language[], preferred: Language): Language {
  return languages.includes(preferred) ? preferred : LANGUAGE_ORDER.find((l) => languages.includes(l)) ?? languages[0]!
}
