import type { Language } from '@practice/judge'

/** Include trailing comments after an opening delimiter. */
export function opensBlock(language: Language): RegExp {
  if (language === 'python') return /^.*[({[:]\s*(?:#.*)?$/
  if (language === 'sql') return /^.*\(\s*(?:--.*)?$/
  return /^.*[({[]\s*(?:\/\/.*)?$/
}
