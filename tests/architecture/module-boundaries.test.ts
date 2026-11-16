import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findViolations, type SourceFile } from './helpers/boundaries'
import {
  SRC_ROOT,
  UPDATE_BASELINES,
  findModuleDirs,
  readText,
  walk,
  writeJson
} from './helpers/source-files'

/**
 * Import boundaries over the real source tree:
 *  - layer-direction: shared <- main | preload | renderer; those three never import each other.
 *  - no-deep-import: any directory with an AGENTS.md is a feature module; outside code imports
 *    only its index file.
 * Existing violations live in boundary-baseline.json and may only shrink.
 */
const BASELINE_FILE = join(__dirname, 'boundary-baseline.json')

function loadBaseline(): string[] {
  try {
    return JSON.parse(readFileSync(BASELINE_FILE, 'utf8')) as string[]
  } catch {
    return []
  }
}

function currentViolationKeys(): string[] {
  const files: SourceFile[] = walk(SRC_ROOT, (n) => /\.(ts|tsx)$/.test(n)).map((path) => ({
    path,
    text: readText(path)
  }))
  return findViolations(files, SRC_ROOT, findModuleDirs())
    .map((v) => v.key)
    .sort()
}

describe('module boundaries', () => {
  const current = currentViolationKeys()

  if (UPDATE_BASELINES) {
    it('rewrites the boundary baseline', () => {
      writeJson(BASELINE_FILE, current)
      expect(Array.isArray(current)).toBe(true)
    })
    return
  }

  const baseline = loadBaseline()

  it('introduces no new boundary violations', () => {
    const fresh = current.filter((k) => !baseline.includes(k))
    expect(fresh).toEqual([])
  })

  it('the boundary baseline has no stale entries', () => {
    const stale = baseline.filter((k) => !current.includes(k))
    expect(stale, 'run: UPDATE_ARCH_BASELINE=1 npx vitest run tests/architecture').toEqual([])
  })
})
