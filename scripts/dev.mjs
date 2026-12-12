#!/usr/bin/env node
// Runs the app (http://localhost:5173) and runner (http://127.0.0.1:5174)
// dev servers together. Ctrl+C stops both.
import { spawn } from 'node:child_process'

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const children = ['@practice/runner', '@practice/web'].map((ws) =>
  spawn(npm, ['run', 'dev', '-w', ws], { stdio: 'inherit', shell: process.platform === 'win32' }),
)

function stop(code = 0) {
  for (const child of children) child.kill()
  process.exit(code)
}
process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())
for (const child of children) child.on('exit', (code) => stop(code ?? 0))
