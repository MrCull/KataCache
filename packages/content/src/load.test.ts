import { describe, expect, it } from 'vitest'
import { csharpWording } from './load.ts'

describe('csharpWording', () => {
  it('finds EF Core and LINQ terms that a SQL learner should not read', () => {
    expect(csharpWording('Filter and sort customers with an EF Core query.')).toBe('EF Core')
    expect(csharpWording('Page through products with Skip and Take in one query.')).toBe('Skip and Take')
    expect(csharpWording('Your method returns IQueryable<Row>.')).toBe('IQueryable')
  })

  it('passes plain SQL wording', () => {
    expect(csharpWording('Use LEFT JOIN, then skip the first page with OFFSET and take ten rows with LIMIT.')).toBeNull()
  })
})
