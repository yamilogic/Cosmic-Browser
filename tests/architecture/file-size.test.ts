import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  SRC_ROOT,
  TESTS_ROOT,
  UPDATE_BASELINES,
  countLines,
  posixRel,
  readText,
  walk,
  writeJson
} from './helpers/source-files'

/**
 * File-size ratchet. New files must stay within the limit. Existing oversized files are listed
 * in file-size-baseline.json with their CURRENT size: they may not grow, and as they shrink the
 * baseline must be lowered (run `UPDATE_ARCH_BASELINE=1 npx vitest run tests/architecture`).
 * The goal of the refactor is an empty baseline.
 */
const SRC_LIMIT = 300
const TEST_LIMIT = 400
const BASELINE_FILE = join(__dirname, 'file-size-baseline.json')

type Baseline = Record<string, number>

function limitFor(relPath: string): number {
  return relPath.startsWith('tests/') ? TEST_LIMIT : SRC_LIMIT
}

function measure(): Record<string, number> {
  const sizes: Record<string, number> = {}
  const src = walk(SRC_ROOT, (n) => /\.(ts|tsx|css)$/.test(n))
  const tests = walk(TESTS_ROOT, (n) => /\.(ts|tsx)$/.test(n))
  for (const abs of [...src, ...tests]) sizes[posixRel(abs)] = countLines(readText(abs))
  return sizes
}

function loadBaseline(): Baseline {
  try {
    return JSON.parse(readFileSync(BASELINE_FILE, 'utf8')) as Baseline
  } catch {
    return {}
  }
}

describe('file size ratchet', () => {
  const sizes = measure()

  if (UPDATE_BASELINES) {
    it('rewrites the baseline from current sizes', () => {
      const next: Baseline = {}
      for (const [path, lines] of Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b))) {
        if (lines > limitFor(path)) next[path] = lines
      }
      writeJson(BASELINE_FILE, next)
      expect(Object.keys(next).length).toBeGreaterThanOrEqual(0)
    })
    return
  }

  const baseline = loadBaseline()

  it(`no source file exceeds ${SRC_LIMIT} lines (tests ${TEST_LIMIT}) unless baselined, and baselined files never grow`, () => {
    const problems: string[] = []
    for (const [path, lines] of Object.entries(sizes)) {
      const allowed = baseline[path] ?? limitFor(path)
      if (lines > allowed) {
        problems.push(
          baseline[path] !== undefined
            ? `${path}: ${lines} lines, grew past its baseline of ${allowed}`
            : `${path}: ${lines} lines, over the ${allowed}-line limit — split it by responsibility`
        )
      }
    }
    expect(problems).toEqual([])
  })

  it('the baseline is tight: no stale, missing or loosened entries', () => {
    const problems: string[] = []
    for (const [path, allowed] of Object.entries(baseline)) {
      const lines = sizes[path]
      if (lines === undefined) problems.push(`${path}: file no longer exists — remove from baseline`)
      else if (lines <= limitFor(path)) problems.push(`${path}: now ${lines} lines (within limit) — remove from baseline`)
      else if (lines < allowed) problems.push(`${path}: now ${lines}, baseline says ${allowed} — lower the baseline`)
    }
    expect(problems, 'run: UPDATE_ARCH_BASELINE=1 npx vitest run tests/architecture').toEqual([])
  })
})
