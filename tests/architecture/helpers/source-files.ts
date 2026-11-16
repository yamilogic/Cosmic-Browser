import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

export const REPO_ROOT = resolve(__dirname, '../../..')
export const SRC_ROOT = join(REPO_ROOT, 'src')
export const TESTS_ROOT = join(REPO_ROOT, 'tests')

const SKIP_DIRS = new Set(['node_modules', 'dist', 'out', '.git', '_parked'])

export function walk(dir: string, accept: (name: string) => boolean): string[] {
  const out: string[] = []
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p, accept))
    else if (accept(name)) out.push(p)
  }
  return out
}

/** Same count as `wc -l` for files ending in a newline; +1 when the last line has none. */
export function countLines(text: string): number {
  if (text.length === 0) return 0
  const n = text.split('\n').length
  return text.endsWith('\n') ? n - 1 : n
}

export function posixRel(abs: string): string {
  return relative(REPO_ROOT, abs).split(sep).join('/')
}

export function readText(abs: string): string {
  return readFileSync(abs, 'utf8')
}

/** Directories under src that contain an AGENTS.md are feature modules. */
export function findModuleDirs(): string[] {
  return walk(SRC_ROOT, (n) => n === 'AGENTS.md').map((p) => resolve(p, '..'))
}

export const UPDATE_BASELINES = process.env.UPDATE_ARCH_BASELINE === '1'

export function writeJson(abs: string, value: unknown): void {
  writeFileSync(abs, JSON.stringify(value, null, 2) + '\n')
}
