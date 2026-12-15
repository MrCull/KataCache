import { describe, expect, it } from 'vitest'
import { beaconTag, parseBeaconToken } from './cloudflare-beacon.ts'

const token = '0123456789abcdef0123456789abcdef'

describe('Cloudflare beacon', () => {
  it('is off when no token is set', () => {
    expect(parseBeaconToken(undefined)).toBeUndefined()
    expect(parseBeaconToken('  ')).toBeUndefined()
  })

  it('refuses anything but a 32-character hex token', () => {
    expect(() => parseBeaconToken(`${token}'><script>`)).toThrow()
    expect(() => parseBeaconToken('abc')).toThrow()
  })

  it('loads the beacon with the token and leaves SPA tracking at its default (on)', () => {
    expect(beaconTag(parseBeaconToken(` ${token} `)!)).toBe(
      `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${token}"}'></script>`,
    )
  })
})
