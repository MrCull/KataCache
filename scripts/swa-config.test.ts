import { describe, expect, it } from 'vitest'
import { runnerConfig, webConfig } from './swa-config.ts'

describe('generated Static Web Apps config', () => {
  it('production runner may only be framed by the app', () => {
    const csp = runnerConfig({ appOrigins: 'https://kata-cache.com' }).globalHeaders['Content-Security-Policy']
    expect(csp).toContain('frame-ancestors https://kata-cache.com')
    expect(csp).toContain("default-src 'none'")
    expect(csp).toContain("connect-src 'self'")
    expect(csp).not.toContain('*')
  })

  it('preview runner uses the wildcard rule it was given', () => {
    const csp = runnerConfig({ appOrigins: 'https://*.azurestaticapps.net' }).globalHeaders['Content-Security-Policy']
    expect(csp).toContain('frame-ancestors https://*.azurestaticapps.net')
  })

  it('app frames only the runner', () => {
    const config = webConfig({ runnerOrigin: 'https://happy-sea-123.5.azurestaticapps.net' })
    expect(config.globalHeaders['Content-Security-Policy']).toContain(
      'frame-src https://happy-sea-123.5.azurestaticapps.net',
    )
  })

  it('app answers unknown URLs with its not-found page and a 404, not the app with a 200', () => {
    const config = webConfig({ runnerOrigin: 'https://run.kata-cache.com' })
    expect(config).not.toHaveProperty('navigationFallback')
    expect(config.responseOverrides['404']).toEqual({ rewrite: '/404.html', statusCode: 404 })
  })

  it('app sends the catalogue\'s old address to / with a permanent redirect, ahead of any other route', () => {
    const { routes } = webConfig({ runnerOrigin: 'https://run.kata-cache.com' })
    expect(routes.slice(0, 2)).toEqual([
      { route: '/challenges', redirect: '/', statusCode: 301 },
      { route: '/challenges/*', redirect: '/', statusCode: 301 },
    ])
  })

  it('app allows nothing from Cloudflare unless analytics is on', () => {
    const config = webConfig({ runnerOrigin: 'https://run.kata-cache.com' })
    expect(config.globalHeaders['Content-Security-Policy']).not.toContain('cloudflareinsights')
    expect(config.globalHeaders['Referrer-Policy']).toBe('no-referrer')
  })

  it('with analytics on, the app may load the beacon and report to Cloudflare only', () => {
    const config = webConfig({ runnerOrigin: 'https://run.kata-cache.com', analytics: true })
    const csp = config.globalHeaders['Content-Security-Policy']
    expect(csp).toContain("script-src 'self' 'wasm-unsafe-eval' https://static.cloudflareinsights.com/beacon.min.js;")
    expect(csp).toContain("connect-src 'self' https://cloudflareinsights.com;")
    expect(csp).toContain('frame-src https://run.kata-cache.com;')
    expect(config.globalHeaders['Referrer-Policy']).toBe('strict-origin')
  })

  it('with Google Analytics on, the app allows only the GA4 hosts', () => {
    const csp = webConfig({ runnerOrigin: 'https://run.kata-cache.com', google: true }).globalHeaders['Content-Security-Policy']
    expect(csp).toContain("script-src 'self' 'wasm-unsafe-eval' https://www.googletagmanager.com;")
    const hosts = 'https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com https://*.google.co.uk https://*.g.doubleclick.net'
    expect(csp).toContain(`img-src 'self' data: ${hosts};`)
    expect(csp).toContain(`connect-src 'self' ${hosts};`)
    expect(csp).not.toContain('googlesyndication')
    expect(webConfig({ runnerOrigin: 'https://run.kata-cache.com' }).globalHeaders['Content-Security-Policy']).not.toContain('google')
  })

  it('runner never allows the analytics beacon', () => {
    const csp = runnerConfig({ appOrigins: 'https://kata-cache.com' }).globalHeaders['Content-Security-Policy']
    expect(csp).not.toContain('cloudflareinsights')
    expect(csp).not.toContain('google')
  })

  it('both sites ask for their own agent cluster', () => {
    expect(webConfig({ runnerOrigin: 'https://run.kata-cache.com' }).globalHeaders['Origin-Agent-Cluster']).toBe('?1')
    expect(runnerConfig({ appOrigins: 'https://kata-cache.com' }).globalHeaders['Origin-Agent-Cluster']).toBe('?1')
  })

  it('refuses a wildcard runner origin for the app', () => {
    expect(() => webConfig({ runnerOrigin: 'https://*.azurestaticapps.net' })).toThrow()
  })

  it('refuses an empty parent list for the runner', () => {
    expect(() => runnerConfig({ appOrigins: ' , ' })).toThrow()
  })
})
