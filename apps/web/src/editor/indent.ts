import type { Language } from '@practice/judge'

/** Include trailing comments after an opening delimiter. */
export function opensBlock(language: Language): RegExp {
  if (language === 'python') return /^.*[({[:]\s*(?:#.*)?$/
  if (language === 'sql') return /^.*\(\s*(?:--.*)?$/
  return /^.*[({[]\s*(?:\/\/.*)?$/
}

// Indent once after an unfinished C# return expression. Subsequent lines
// starting with a dot inherit that indent, as does the starter's .Select.
export const csharpReturnChain = {
  beforeText: /^\s*return\s+\w+(?:\.\w+)+(?:\([^;]*\))?\s*$/,
  afterText: /^[ \t]*(?:\.|\n|$)/,
}
