#!/usr/bin/env node
/**
 * Runs a command with ELECTRON_RUN_AS_NODE removed from its environment, on every OS.
 *
 *   node scripts/clean-env.mjs electron-vite dev
 *
 * Why: when ELECTRON_RUN_AS_NODE is set (some editors/terminals export it), Electron behaves as plain
 * Node instead of opening its window. The npm scripts used `env -u ELECTRON_RUN_AS_NODE ...`, which
 * only exists on Linux/macOS, so `npm run dev` failed on Windows.
 */
import { spawn } from 'node:child_process'

const [command, ...args] = process.argv.slice(2)
if (!command) {
  console.error('usage: node scripts/clean-env.mjs <command> [args...]')
  process.exit(2)
}

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE

// On Windows the npm-installed tools are .cmd shims, which need a shell to resolve.
const child = spawn(command, args, { stdio: 'inherit', env, shell: process.platform === 'win32' })
child.on('error', (err) => {
  console.error(`[clean-env] could not start "${command}": ${err.message}`)
  process.exit(127)
})
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)))
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig))
