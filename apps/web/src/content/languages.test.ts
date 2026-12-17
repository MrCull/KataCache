import { describe, expect, it } from 'vitest'
import { openingLanguage } from './languages.ts'

describe('openingLanguage', () => {
  it('keeps the preferred language when the challenge offers it', () => {
    expect(openingLanguage(['csharp', 'sql'], 'csharp')).toBe('csharp')
  })
  it('otherwise opens in the first offered language in site order, so a query lab opens in SQL', () => {
    expect(openingLanguage(['csharp', 'sql'], 'javascript')).toBe('sql')
    expect(openingLanguage(['csharp', 'javascript'], 'typescript')).toBe('javascript')
  })
})
