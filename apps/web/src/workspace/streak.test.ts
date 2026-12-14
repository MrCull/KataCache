import { describe, expect, it } from 'vitest'
import { localDay } from '../storage/db.ts'
import { streak } from './streak.ts'

describe('day streak', () => {
  it('counts consecutive days ending today', () => {
    expect(streak(['2026-12-12', '2026-12-13', '2026-12-14'], '2026-12-14')).toBe(3)
  })

  it('still counts up to yesterday before today has a pass', () => {
    expect(streak(['2026-12-12', '2026-12-13'], '2026-12-14')).toBe(2)
  })

  it('resets to 0 after a missed day', () => {
    expect(streak(['2026-12-11', '2026-12-12'], '2026-12-14')).toBe(0)
    expect(streak(['2026-12-10', '2026-12-12', '2026-12-13', '2026-12-14'], '2026-12-14')).toBe(3)
  })

  it('crosses month and year ends, and ignores duplicates and order', () => {
    expect(streak(['2027-01-01', '2026-12-31', '2026-12-31', '2026-12-30'], '2027-01-01')).toBe(3)
    expect(streak(['2028-02-29', '2028-03-01'], '2028-03-01')).toBe(2)
  })

  it('is 0 with no passes', () => {
    expect(streak([], '2026-12-14')).toBe(0)
  })

  it('uses the local date, so a late-evening pass counts for that evening', () => {
    expect(localDay(new Date(2026, 11, 14, 23, 59))).toBe('2026-12-14')
    expect(localDay(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05')
  })
})
