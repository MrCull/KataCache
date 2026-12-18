/**
 * Serves the built app and runner with the deployed headers, on the ports e2e
 * uses (app localhost:5173, runner 127.0.0.1:5174), for checking a build by hand.
 * Run `npm run build` first; Ctrl+C stops both.
 */
import { spawn } from 'node:child_process'

const servers = [
  ['apps/web/dist', '5173', 'localhost'],
  ['apps/runner/dist', '5174', '127.0.0.1'],
].map(([root, port, host]) =>
  spawn(process.execPath, ['scripts/serve-dist.mjs', '--root', root, '--port', port, '--host', host], { stdio: 'inherit' }),
)
const stop = () => servers.forEach((s) => s.kill())
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
for (const s of servers) s.on('exit', (code) => { if (code) { stop(); process.exitCode = code } })
