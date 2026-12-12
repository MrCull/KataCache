import {
  PROTOCOL_VERSION,
  originMatches,
  parseAppToRunner,
  parseHello,
  parseOriginList,
  type RunnerToApp,
} from '@practice/contracts'

const allowedParents = parseOriginList(__APP_ORIGINS__)
let port: MessagePort | null = null

function send(message: RunnerToApp) {
  port?.postMessage(message)
}

function onPortMessage(event: MessageEvent) {
  const message = parseAppToRunner(event.data)
  if (!message) return // drop anything malformed
  switch (message.kind) {
    case 'ping':
      send({ kind: 'pong', protocolVersion: PROTOCOL_VERSION, seq: message.seq })
      break
  }
}

function onWindowMessage(event: MessageEvent) {
  // Only one handshake per page load; later window messages are ignored.
  if (port) return
  // Must be framed, and the message must come from our direct parent...
  if (window.parent === window || event.source !== window.parent) return
  // ...which must be an allowed app origin.
  if (!originMatches(event.origin, allowedParents)) return
  const hello = parseHello(event.data)
  const transferred = event.ports[0]
  if (!hello || !transferred || event.ports.length !== 1) return

  if (hello.protocolVersion !== PROTOCOL_VERSION) {
    transferred.postMessage({
      kind: 'reject',
      sessionId: hello.sessionId,
      reason: 'protocol-mismatch',
      supportedVersions: [PROTOCOL_VERSION],
    } satisfies RunnerToApp)
    transferred.close()
    return
  }

  port = transferred
  port.onmessage = onPortMessage
  window.removeEventListener('message', onWindowMessage)
  send({
    kind: 'ready',
    protocolVersion: PROTOCOL_VERSION,
    sessionId: hello.sessionId,
    runnerBuild: __RUNNER_BUILD__,
  })
}

window.addEventListener('message', onWindowMessage)
