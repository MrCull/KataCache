import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { APP, RUNNER, STRANGER } from './origins.ts'

type HelloOptions = {
  runnerUrl: string
  hello: Record<string, unknown>
  /** 'frame' embeds the runner; 'popup' opens it with window.open. */
  via?: 'frame' | 'popup'
  /** Send a second hello after the first one succeeds. */
  secondHello?: boolean
  waitMs?: number
}

/** Runs inside the page under test. Returns what the runner said, if anything. */
async function sayHello(page: Page, opts: HelloOptions) {
  return page.evaluate(async ({ runnerUrl, hello, via = 'frame', secondHello = false, waitMs = 1500 }) => {
    const origin = new URL(runnerUrl).origin
    let target: Window | null
    if (via === 'popup') {
      target = window.open(runnerUrl, '_blank')
      await new Promise((r) => setTimeout(r, 1000))
    } else {
      const frame = document.createElement('iframe')
      frame.src = runnerUrl
      const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }))
      document.body.appendChild(frame)
      await loaded
      target = frame.contentWindow
    }
    const exchange = () =>
      new Promise<unknown>((resolve) => {
        const channel = new MessageChannel()
        channel.port1.onmessage = (e) => resolve(e.data)
        setTimeout(() => resolve('no-reply'), waitMs)
        try {
          target!.postMessage(hello, origin, [channel.port2])
        } catch (err) {
          resolve(`post-failed: ${String(err)}`)
        }
      })
    const first = await exchange()
    const second = secondHello ? await exchange() : undefined
    return { first, second }
  }, opts)
}

/** The runner must stay silent (or the browser must refuse delivery). */
function expectSilence(reply: unknown) {
  expect(reply === 'no-reply' || String(reply).startsWith('post-failed')).toBe(true)
}

const goodHello = { kind: 'hello', protocolVersion: 1, sessionId: 'test-session' }

test('app connects to the runner over a dedicated channel and gets pongs', async ({ page }) => {
  await page.goto('/diagnostics')
  await expect(page.getByTestId('runner-status')).toContainText('Connected')
  await expect(page.getByTestId('runner-latency')).toContainText('Round trip')
})

test('runner rejects a mismatched protocol version', async ({ page }) => {
  await page.goto('/challenges')
  const { first } = await sayHello(page, {
    runnerUrl: `${RUNNER}/`,
    hello: { ...goodHello, protocolVersion: 999 },
  })
  expect(first).toEqual({
    kind: 'reject',
    sessionId: 'test-session',
    reason: 'protocol-mismatch',
    supportedVersions: [1],
  })
})

test('runner ignores a malformed hello', async ({ page }) => {
  await page.goto('/challenges')
  const { first } = await sayHello(page, {
    runnerUrl: `${RUNNER}/`,
    hello: { ...goodHello, extra: 'field' },
  })
  expect(first).toBe('no-reply')
})

test('runner accepts only one handshake per page load', async ({ page }) => {
  await page.goto('/challenges')
  const { first, second } = await sayHello(page, { runnerUrl: `${RUNNER}/`, hello: goodHello, secondHello: true })
  expect(first).toMatchObject({ kind: 'ready', sessionId: 'test-session' })
  expect(second).toBe('no-reply')
})

test.describe('strangers', () => {
  // The browser rightly logs blocked framing and mismatched postMessage targets here.
  test.use({ allowConsoleErrors: true })

  test('runner ignores a stranger that frames it', async ({ page }) => {
    await page.goto(STRANGER)
    const { first } = await sayHello(page, { runnerUrl: `${RUNNER}/`, hello: goodHello })
    expectSilence(first)
  })

  test('runner ignores a hello from a window that is not its parent', async ({ page }) => {
    await page.goto(STRANGER)
    const { first } = await sayHello(page, { runnerUrl: `${RUNNER}/`, hello: goodHello, via: 'popup' })
    expectSilence(first)
  })
})

test('runner refuses to be framed by other sites (CSP frame-ancestors)', async ({ request }) => {
  const response = await request.get(`${RUNNER}/`)
  const csp = response.headers()['content-security-policy'] ?? ''
  expect(csp).toContain(`frame-ancestors ${APP}`)
  expect(csp).not.toContain(STRANGER)
  expect(csp).toContain("default-src 'none'")
})

test('app only allows the runner as a frame and cannot itself be framed', async ({ request }) => {
  const response = await request.get('/challenges')
  const csp = response.headers()['content-security-policy'] ?? ''
  expect(csp).toContain(`frame-src ${RUNNER}`)
  expect(csp).toContain("frame-ancestors 'none'")
})

test('analytics stay off unless a production token is set, and never reach the runner', async ({ request }) => {
  const app = await request.get('/challenges')
  expect(app.headers()['content-security-policy']).not.toMatch(/cloudflareinsights|google/)
  expect(await app.text()).not.toContain('cloudflareinsights')
  const runner = await request.get(`${RUNNER}/`)
  expect(runner.headers()['content-security-policy']).not.toMatch(/cloudflareinsights|google/)
  expect(await runner.text()).not.toMatch(/cloudflareinsights|googletagmanager/)
  expect(runner.headers()['origin-agent-cluster']).toBe('?1')
})

test.describe('static hosting routes', () => {
  test('a deep link loads directly and survives a refresh', async ({ page }) => {
    await page.goto('/solve/pair-sum/typescript')
    await expect(page.getByRole('heading', { name: 'Pair sum', level: 1 })).toBeVisible()
    await expect(page.getByRole('radiogroup', { name: 'Language' }).getByRole('radio', { name: 'TypeScript' })).toBeChecked()
    await page.reload()
    await expect(page.getByRole('radiogroup', { name: 'Language' }).getByRole('radio', { name: 'TypeScript' })).toBeChecked()
  })

  test('missing assets are real 404s, not the SPA shell', async ({ request }) => {
    expect((await request.get('/assets/missing.js')).status()).toBe(404)
    expect((await request.get('/missing.wasm')).status()).toBe(404)
  })
})
