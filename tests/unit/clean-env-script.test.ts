import { spawnSync, type SpawnSyncReturns } from 'node:child_process'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * `env -u ELECTRON_RUN_AS_NODE <cmd>` does not exist on Windows, so `npm run dev` / `start` failed
 * there. scripts/clean-env.mjs does the same job in Node: run a command with ELECTRON_RUN_AS_NODE
 * removed (Electron must open its GUI, not behave as plain Node), on Linux, macOS and Windows.
 */
const SCRIPT = resolve(__dirname, '../../scripts/clean-env.mjs')
const run = (args: string[], env: NodeJS.ProcessEnv = {}): SpawnSyncReturns<string> =>
  spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', env: { ...process.env, ...env } })

describe('scripts/clean-env.mjs', () => {
  it('removes ELECTRON_RUN_AS_NODE for the child, keeps the other variables', () => {
    const r = run(['node', '-e', "console.log(String(process.env.ELECTRON_RUN_AS_NODE)+'|'+process.env.KEEP_ME)"], {
      ELECTRON_RUN_AS_NODE: '1',
      KEEP_ME: 'yes'
    })
    expect(String(r.stdout).trim()).toBe('undefined|yes')
  })

  it("passes the child's exit code through", () => {
    expect(run(['node', '-e', 'process.exit(3)']).status).toBe(3)
    expect(run(['node', '-e', 'process.exit(0)']).status).toBe(0)
  })

  it('fails clearly when no command is given or the command does not exist', () => {
    const none = run([])
    expect(none.status).not.toBe(0)
    expect(String(none.stderr)).toContain('usage')
    expect(run(['definitely-not-a-real-command-xyz']).status).not.toBe(0)
  })
})
