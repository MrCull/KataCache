import { describe, expect, it } from 'vitest'
import { originMatches, parseOriginList, parseOriginRule } from './origins.ts'

describe('origin rules', () => {
  const prod = parseOriginList('https://kata-cache.com')
  const preview = parseOriginList('https://*.azurestaticapps.net')

  it('matches an exact origin only', () => {
    expect(originMatches('https://kata-cache.com', prod)).toBe(true)
    expect(originMatches('http://kata-cache.com', prod)).toBe(false)
    expect(originMatches('https://www.kata-cache.com', prod)).toBe(false)
    expect(originMatches('https://kata-cache.com:8443', prod)).toBe(false)
    expect(originMatches('https://kata-cache.com.evil.example', prod)).toBe(false)
    expect(originMatches('https://evilkata-cache.com', prod)).toBe(false)
  })

  it('wildcards match subdomains but not the bare suffix or look-alikes', () => {
    expect(originMatches('https://happy-sea-123-7.westeurope.5.azurestaticapps.net', preview)).toBe(true)
    expect(originMatches('https://azurestaticapps.net', preview)).toBe(false)
    expect(originMatches('https://evilazurestaticapps.net', preview)).toBe(false)
    expect(originMatches('https://x.azurestaticapps.net.evil.example', preview)).toBe(false)
  })

  it('rejects things that are not serialised origins', () => {
    expect(originMatches('null', prod)).toBe(false)
    expect(originMatches('https://kata-cache.com/', prod)).toBe(false)
    expect(originMatches('https://user@kata-cache.com', prod)).toBe(false)
  })

  it('refuses malformed or over-broad rules', () => {
    expect(() => parseOriginRule('kata-cache.com')).toThrow()
    expect(() => parseOriginRule('https://*.net')).toThrow()
    expect(() => parseOriginRule('https://kata-cache.com/path')).toThrow()
    expect(() => parseOriginRule('*')).toThrow()
  })

  it('handles local development origins with ports', () => {
    const local = parseOriginList('http://localhost:5173')
    expect(originMatches('http://localhost:5173', local)).toBe(true)
    expect(originMatches('http://localhost:5175', local)).toBe(false)
  })
})
