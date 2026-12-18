import { describe, expect, it } from 'vitest'
import type { ClassEntry } from '@practice/judge'
import { callIn, constructorIn, nameIn, openingLanguage } from './languages.ts'

describe('openingLanguage', () => {
  it('keeps the preferred language when the challenge offers it', () => {
    expect(openingLanguage(['csharp', 'sql'], 'csharp')).toBe('csharp')
  })
  it('otherwise opens in the first offered language in site order, so a query lab opens in SQL', () => {
    expect(openingLanguage(['csharp', 'sql'], 'javascript')).toBe('sql')
    expect(openingLanguage(['csharp', 'javascript'], 'typescript')).toBe('javascript')
  })
})

describe('spelling names in the learner\'s language', () => {
  const entry = { kind: 'class', name: 'LruCache', constructor: [], methods: [] } as unknown as ClassEntry
  it('uses snake_case in Python and leaves other languages as written', () => {
    expect(nameIn('python', 'pairSum')).toBe('pair_sum')
    expect(nameIn('java', 'pairSum')).toBe('pairSum')
    expect(nameIn(undefined, 'pairSum')).toBe('pairSum')
  })
  it('writes calls as each language does', () => {
    expect(callIn('javascript', ['getValue', 1])).toBe('getValue(1)')
    expect(callIn('csharp', ['getValue', 1])).toBe('GetValue(1)')
    expect(callIn('python', ['getValue', 1])).toBe('get_value(1)')
  })
  it('drops `new` from a Python constructor', () => {
    expect(constructorIn('typescript', entry, [2])).toBe('new LruCache(2)')
    expect(constructorIn('python', entry, [2])).toBe('LruCache(2)')
  })
})
