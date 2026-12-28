import { callText, constructorText, snakeCase, type ClassEntry, type Language } from '@practice/judge'

export const LANGUAGE_NAMES: Record<Language, string> = { csharp: 'C#', java: 'Java', javascript: 'JavaScript', python: 'Python', sql: 'SQL', typescript: 'TypeScript' }

/** How the workspace treats each language. Behaviour that differs by language belongs here, not in `language === '…'` checks. */
export type LanguageTraits = {
  /** File extension of the editor model. */
  extension: string
  /** Spaces per indent level in the editor. */
  indent: 2 | 4
  /** How to print a value while debugging, shown in the results' console; null when the language has no console. */
  logExample: string | null
  /** What starts a line comment, for the Comment button and Ctrl+/ on phones. */
  lineComment: '//' | '#' | '--'
  /** What the phone's plain editor lacks that the desktop editor has, or null when it lacks nothing. */
  desktopOnly: string | null
}

export const LANGUAGE_TRAITS: Record<Language, LanguageTraits> = {
  csharp: { extension: 'cs', logExample: 'Console.WriteLine($"total = {total}");', lineComment: '//', indent: 4, desktopOnly: 'Autocomplete is available on desktop.' },
  java: { extension: 'java', logExample: 'System.out.println("total = " + total);', lineComment: '//', indent: 4, desktopOnly: 'Autocomplete is available on desktop.' },
  javascript: { extension: 'js', logExample: 'console.log("total =", total);', lineComment: '//', indent: 2, desktopOnly: 'Autocomplete is available on desktop.' },
  python: { extension: 'py', logExample: 'print("total =", total)', lineComment: '#', indent: 4, desktopOnly: null },
  sql: { extension: 'sql', logExample: null, lineComment: '--', indent: 2, desktopOnly: null },
  typescript: { extension: 'ts', logExample: 'console.log("total =", total);', lineComment: '//', indent: 2, desktopOnly: 'Autocomplete and live type errors are available on desktop.' },
}

/** A challenge's function or parameter name as the learner's language spells it: Python uses snake_case. */
export function nameIn(language: Language | undefined, name: string): string {
  return language === 'python' ? snakeCase(name) : name
}

/** One call of a class challenge as the learner's language writes it: `get(1)`, C# `Get(1)`, Python `get(1)` in snake_case. */
export function callIn(language: Language | undefined, call: readonly unknown[]): string {
  return language === 'python' ? callText(call).replace(/^\w+/, snakeCase) : callText(call, language === 'csharp')
}

/** A class challenge's constructor call: `new LruCache(2)`, or `LruCache(2)` in Python. */
export function constructorIn(language: Language | undefined, entry: ClassEntry, args: readonly unknown[]): string {
  return constructorText(entry, args).slice(language === 'python' ? 4 : 0)
}

/**
 * JavaScript first for newcomers (docs/decisions/2026-12-14-javascript-default.md). SQL comes before
 * C#, so a query lab opens in SQL for a new visitor (docs/decisions/2026-12-17-sql-python-java.md).
 */
export const LANGUAGE_ORDER: readonly Language[] = ['javascript', 'typescript', 'python', 'sql', 'csharp', 'java']

/** Where a challenge opens: the preferred language if it offers it, otherwise its first in LANGUAGE_ORDER, so a query lab opens in SQL. */
export function openingLanguage(languages: readonly Language[], preferred: Language): Language {
  return languages.includes(preferred) ? preferred : LANGUAGE_ORDER.find((l) => languages.includes(l)) ?? languages[0]!
}
