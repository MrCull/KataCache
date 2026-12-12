import { describe, expect, it } from 'vitest'
import { PROTOCOL_VERSION, parseAppToRunner, parseHello, parseRunnerToApp } from './protocol.ts'

describe('parseHello', () => {
  it('accepts a well-formed hello, including other versions (runner decides)', () => {
    expect(parseHello({ kind: 'hello', protocolVersion: 1, sessionId: 'abc' })).toEqual({
      kind: 'hello',
      protocolVersion: 1,
      sessionId: 'abc',
    })
    expect(parseHello({ kind: 'hello', protocolVersion: 7, sessionId: 'abc' })?.protocolVersion).toBe(7)
  })

  it.each([
    ['null', null],
    ['array', []],
    ['wrong kind', { kind: 'helo', protocolVersion: 1, sessionId: 'a' }],
    ['extra field', { kind: 'hello', protocolVersion: 1, sessionId: 'a', x: 1 }],
    ['missing id', { kind: 'hello', protocolVersion: 1 }],
    ['zero version', { kind: 'hello', protocolVersion: 0, sessionId: 'a' }],
    ['fractional version', { kind: 'hello', protocolVersion: 1.5, sessionId: 'a' }],
    ['string version', { kind: 'hello', protocolVersion: '1', sessionId: 'a' }],
    ['id with markup', { kind: 'hello', protocolVersion: 1, sessionId: '<b>' }],
    ['overlong id', { kind: 'hello', protocolVersion: 1, sessionId: 'a'.repeat(65) }],
  ])('rejects %s', (_label, value) => {
    expect(parseHello(value)).toBeNull()
  })

  it('ignores inherited properties', () => {
    const proto = { kind: 'hello', protocolVersion: 1, sessionId: 'a' }
    expect(parseHello(Object.create(proto))).toBeNull()
  })
})

describe('parseAppToRunner', () => {
  it('accepts a ping for the current protocol only', () => {
    expect(parseAppToRunner({ kind: 'ping', protocolVersion: PROTOCOL_VERSION, seq: 0 })).toEqual({
      kind: 'ping',
      protocolVersion: PROTOCOL_VERSION,
      seq: 0,
    })
    expect(parseAppToRunner({ kind: 'ping', protocolVersion: 2, seq: 0 })).toBeNull()
    expect(parseAppToRunner({ kind: 'ping', protocolVersion: 1, seq: -1 })).toBeNull()
    expect(parseAppToRunner({ kind: 'execute' })).toBeNull()
  })
})

describe('parseRunnerToApp', () => {
  it('accepts ready, reject and pong', () => {
    expect(parseRunnerToApp({ kind: 'ready', protocolVersion: 1, sessionId: 's', runnerBuild: 'abc' })?.kind).toBe('ready')
    expect(
      parseRunnerToApp({ kind: 'reject', sessionId: 's', reason: 'protocol-mismatch', supportedVersions: [1] })?.kind,
    ).toBe('reject')
    expect(parseRunnerToApp({ kind: 'pong', protocolVersion: 1, seq: 3 })).toEqual({
      kind: 'pong',
      protocolVersion: 1,
      seq: 3,
    })
  })

  it('rejects a ready for another protocol or with junk fields', () => {
    expect(parseRunnerToApp({ kind: 'ready', protocolVersion: 2, sessionId: 's', runnerBuild: 'b' })).toBeNull()
    expect(parseRunnerToApp({ kind: 'ready', protocolVersion: 1, sessionId: 's', runnerBuild: 'b', score: 100 })).toBeNull()
    expect(
      parseRunnerToApp({ kind: 'reject', sessionId: 's', reason: 'other', supportedVersions: [1] }),
    ).toBeNull()
    expect(
      parseRunnerToApp({ kind: 'reject', sessionId: 's', reason: 'protocol-mismatch', supportedVersions: ['1'] }),
    ).toBeNull()
  })
})
