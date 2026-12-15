import { describe, expect, it } from 'vitest'
import { parseMeasurementId } from './google-analytics.ts'

describe('GA measurement id', () => {
  it('is off when unset', () => {
    expect(parseMeasurementId(undefined)).toBeUndefined()
    expect(parseMeasurementId(' ')).toBeUndefined()
  })
  it('accepts a G- id and refuses anything else', () => {
    expect(parseMeasurementId(' G-AB12CD34EF ')).toBe('G-AB12CD34EF')
    expect(() => parseMeasurementId('UA-12345-1')).toThrow()
    expect(() => parseMeasurementId('G-ABC"><script>')).toThrow()
  })
})
