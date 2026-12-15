// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

type Layer = { dataLayer?: IArguments[] }
const layer = () => ((window as unknown as Layer).dataLayer ?? []).map((a) => Array.from(a))

let appended: Node[] = []

beforeEach(() => {
  vi.resetModules()
  delete (window as unknown as Layer).dataLayer
  appended = []
  // Keep the script out of the document: happy-dom would try to fetch it.
  vi.spyOn(document.head, 'append').mockImplementation((...nodes) => void appended.push(...(nodes as Node[])))
})

describe('analytics', () => {
  it('does nothing without a measurement id', async () => {
    const { initAnalytics, track } = await import('./analytics.ts')
    initAnalytics('')
    track('run_tests', { score: 100 })
    expect((window as unknown as Layer).dataLayer).toBeUndefined()
    expect(appended).toEqual([])
  })

  it('loads gtag.js with a host-only cookie and no automatic page view', async () => {
    const { initAnalytics } = await import('./analytics.ts')
    initAnalytics('G-TEST123')
    expect((appended[0] as HTMLScriptElement).getAttribute('src')).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST123')
    expect(layer()[1]).toEqual([
      'config',
      'G-TEST123',
      { send_page_view: false, cookie_domain: 'none', cookie_flags: 'SameSite=Strict;Secure' },
    ])
  })

  it('queues events once started', async () => {
    const { initAnalytics, track } = await import('./analytics.ts')
    initAnalytics('G-TEST123')
    track('challenge_open', { challenge_id: 'pair-sum', language: 'csharp' })
    expect(layer().at(-1)).toEqual(['event', 'challenge_open', { challenge_id: 'pair-sum', language: 'csharp' }])
  })
})
