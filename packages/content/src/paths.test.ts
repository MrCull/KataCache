import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ChallengeMeta } from '@practice/judge'
import { loadAll, type LoadedChallenge } from './load.ts'
import { validatePath } from './paths.ts'

const challenge = (id: string, languages: ChallengeMeta['languages']) => ({ meta: { id, languages } }) as LoadedChallenge
const challenges = [challenge('filter', ['csharp']), challenge('join', ['csharp']), challenge('pair-sum', ['javascript'])]
const valid = {
  schemaVersion: 1,
  id: 'ef-core',
  title: 'EF Core queries',
  summary: 'Two steps.',
  language: 'csharp',
  steps: [
    { skill: 'Filter', challenge: 'filter' },
    { skill: 'Join', challenge: 'join' },
  ],
}
const problems = (value: unknown) => validatePath(value, 'ef-core', challenges).problems.map((p) => `${p.path} ${p.message}`)

describe('guided paths', () => {
  it('accepts a path whose steps are challenges in its language', () => {
    const { schemaVersion: _, ...path } = valid
    expect(validatePath(valid, 'ef-core', challenges)).toEqual({ path, problems: [] })
  })

  it('rejects unknown, missing and duplicated steps, and steps in another language', () => {
    expect(
      problems({
        ...valid,
        steps: [
          { skill: 'Filter', challenge: 'filter' },
          { skill: 'Again', challenge: 'filter' },
          { skill: 'Missing', challenge: 'nope' },
          { skill: 'Sum', challenge: 'pair-sum', extra: 1 },
        ],
      }),
    ).toEqual([
      '$.steps[1].challenge "filter" is already a step',
      '$.steps[2].challenge "nope" is not a challenge',
      '$.steps[3].extra is not a known field',
      '$.steps[3].challenge "pair-sum" isn\'t offered in csharp',
    ])
  })

  it('rejects a file name that differs from the id, and unknown fields', () => {
    expect(validatePath({ ...valid, colour: 'red' }, 'efcore', challenges).problems.map((p) => p.path)).toEqual(['$.colour', '$.id'])
  })

  it('ships the EF Core path, ending with the spending report', async () => {
    const { paths, problems } = await loadAll(resolve(import.meta.dirname, '../../../challenges'))
    expect(problems).toEqual([])
    const ef = paths.find((p) => p.id === 'ef-core')!
    expect(ef.steps).toHaveLength(5)
    expect(ef.steps.at(-1)!.challenge).toBe('customer-spending-report')
  })
})
