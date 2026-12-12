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

  it('app frames only the runner and has an SPA fallback that excludes assets', () => {
    const config = webConfig({ runnerOrigin: 'https://happy-sea-123.5.azurestaticapps.net' })
    expect(config.globalHeaders['Content-Security-Policy']).toContain(
      'frame-src https://happy-sea-123.5.azurestaticapps.net',
    )
    expect(config.navigationFallback.exclude).toContain('/assets/*')
  })

  it('refuses a wildcard runner origin for the app', () => {
    expect(() => webConfig({ runnerOrigin: 'https://*.azurestaticapps.net' })).toThrow()
  })

  it('refuses an empty parent list for the runner', () => {
    expect(() => runnerConfig({ appOrigins: ' , ' })).toThrow()
  })
})
