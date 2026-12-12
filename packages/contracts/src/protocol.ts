/**
 * Wire protocol between the app (trusted parent) and the runner (isolated
 * cross-site iframe that will execute learner code).
 *
 * Handshake:
 *   1. App creates an iframe pointing at the runner origin and waits for `load`.
 *   2. App creates a MessageChannel and posts a `hello` to the iframe window,
 *      targeted at the exact runner origin, transferring `port2`.
 *   3. Runner accepts the hello only if it came from `window.parent` and from
 *      an allowed parent origin. It then answers on the transferred port with
 *      `ready` (protocol matches) or `reject` (protocol mismatch).
 *   4. All further traffic uses the dedicated port. The runner ignores any later
 *      window messages.
 *
 * Every message is validated on receipt by both sides. Anything that does not
 * parse is dropped. Never trust a field you have not validated here.
 */

export const PROTOCOL_VERSION = 1 as const

/** Upper bound for any single message we are willing to inspect. */
export const MAX_ID_LENGTH = 64

export type Hello = {
  kind: 'hello'
  protocolVersion: number
  sessionId: string
}

export type Ready = {
  kind: 'ready'
  protocolVersion: number
  sessionId: string
  runnerBuild: string
}

export type RejectReason = 'protocol-mismatch'

export type Reject = {
  kind: 'reject'
  sessionId: string
  reason: RejectReason
  supportedVersions: number[]
}

export type Ping = {
  kind: 'ping'
  protocolVersion: number
  seq: number
}

export type Pong = {
  kind: 'pong'
  protocolVersion: number
  seq: number
}

/** Messages the app sends to the runner over the dedicated port. */
export type AppToRunner = Ping
/** Messages the runner sends to the app over the dedicated port. */
export type RunnerToApp = Ready | Reject | Pong

type Rec = Record<string, unknown>

function isRecord(value: unknown): value is Rec {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasExactKeys(value: Rec, keys: readonly string[]): boolean {
  const own = Object.keys(value)
  return own.length === keys.length && keys.every((k) => Object.hasOwn(value, k))
}

function isId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= MAX_ID_LENGTH &&
    /^[A-Za-z0-9_-]+$/.test(value)
  )
}

function isVersion(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isSeq(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function parseHello(value: unknown): Hello | null {
  if (!isRecord(value) || value.kind !== 'hello') return null
  if (!hasExactKeys(value, ['kind', 'protocolVersion', 'sessionId'])) return null
  if (!isVersion(value.protocolVersion) || !isId(value.sessionId)) return null
  return { kind: 'hello', protocolVersion: value.protocolVersion, sessionId: value.sessionId }
}

export function parseAppToRunner(value: unknown): AppToRunner | null {
  if (!isRecord(value)) return null
  if (value.kind === 'ping') {
    if (!hasExactKeys(value, ['kind', 'protocolVersion', 'seq'])) return null
    if (value.protocolVersion !== PROTOCOL_VERSION || !isSeq(value.seq)) return null
    return { kind: 'ping', protocolVersion: PROTOCOL_VERSION, seq: value.seq }
  }
  return null
}

export function parseRunnerToApp(value: unknown): RunnerToApp | null {
  if (!isRecord(value)) return null
  switch (value.kind) {
    case 'ready': {
      if (!hasExactKeys(value, ['kind', 'protocolVersion', 'sessionId', 'runnerBuild'])) return null
      if (value.protocolVersion !== PROTOCOL_VERSION) return null
      if (!isId(value.sessionId)) return null
      if (typeof value.runnerBuild !== 'string' || value.runnerBuild.length > MAX_ID_LENGTH) return null
      return {
        kind: 'ready',
        protocolVersion: PROTOCOL_VERSION,
        sessionId: value.sessionId,
        runnerBuild: value.runnerBuild,
      }
    }
    case 'reject': {
      if (!hasExactKeys(value, ['kind', 'sessionId', 'reason', 'supportedVersions'])) return null
      if (!isId(value.sessionId) || value.reason !== 'protocol-mismatch') return null
      const versions = value.supportedVersions
      if (!Array.isArray(versions) || versions.length > 16 || !versions.every(isVersion)) return null
      return { kind: 'reject', sessionId: value.sessionId, reason: 'protocol-mismatch', supportedVersions: [...versions] }
    }
    case 'pong': {
      if (!hasExactKeys(value, ['kind', 'protocolVersion', 'seq'])) return null
      if (value.protocolVersion !== PROTOCOL_VERSION || !isSeq(value.seq)) return null
      return { kind: 'pong', protocolVersion: PROTOCOL_VERSION, seq: value.seq }
    }
    default:
      return null
  }
}
