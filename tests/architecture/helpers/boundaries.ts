import { dirname, join, relative, resolve, sep } from 'node:path'

/**
 * Pure import-boundary checker (no dependencies). Used by module-boundaries.test.ts and unit
 * tested in boundaries-logic.test.ts. Rules:
 *  - layer-direction: shared <- (main | preload | renderer); main, preload and renderer never
 *    import each other.
 *  - no-deep-import: a directory that contains AGENTS.md is a feature module; code outside it
 *    may import only its index file, never its internals.
 */
export type Area = 'main' | 'renderer' | 'preload' | 'shared'

export interface SourceFile {
  /** absolute path */
  path: string
  text: string
}

export interface Violation {
  rule: 'layer-direction' | 'no-deep-import'
  /** importer, relative to srcRoot, posix separators */
  from: string
  /** import specifier as written */
  spec: string
  /** stable key used by the baseline file */
  key: string
}

const ALLOWED_TARGETS: Record<Area, Area[]> = {
  shared: ['shared'],
  preload: ['preload', 'shared'],
  main: ['main', 'shared'],
  renderer: ['renderer', 'shared']
}

export function extractSpecifiers(text: string): string[] {
  const out: string[] = []
  const re =
    /(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    const spec = m[1] ?? m[2] ?? m[3]
    if (spec) out.push(spec)
  }
  return out
}

function toPosix(p: string): string {
  return p.split(sep).join('/')
}

export function areaOf(absPath: string, srcRoot: string): Area | null {
  const first = toPosix(relative(srcRoot, absPath)).split('/')[0]
  return first === 'main' || first === 'renderer' || first === 'preload' || first === 'shared'
    ? first
    : null
}

/** Resolve a specifier to an absolute path without extension, or null for packages. */
export function resolveSpecifier(spec: string, importer: string, srcRoot: string): string | null {
  if (spec.startsWith('@shared/')) return join(srcRoot, 'shared', spec.slice('@shared/'.length))
  if (spec.startsWith('@renderer/')) {
    return join(srcRoot, 'renderer', 'src', spec.slice('@renderer/'.length))
  }
  if (spec.startsWith('.')) return resolve(dirname(importer), spec)
  return null
}

function isInside(target: string, dir: string): boolean {
  return target === dir || target.startsWith(dir + sep)
}

export function findViolations(
  files: SourceFile[],
  srcRoot: string,
  moduleDirs: string[]
): Violation[] {
  const violations: Violation[] = []
  for (const file of files) {
    const fromArea = areaOf(file.path, srcRoot)
    if (!fromArea) continue
    const from = toPosix(relative(srcRoot, file.path))
    for (const spec of extractSpecifiers(file.text)) {
      const target = resolveSpecifier(spec, file.path, srcRoot)
      if (!target) continue

      const toArea = areaOf(target, srcRoot)
      if (toArea && !ALLOWED_TARGETS[fromArea].includes(toArea)) {
        violations.push({
          rule: 'layer-direction',
          from,
          spec,
          key: `layer-direction: ${from} -> ${spec}`
        })
      }

      for (const mod of moduleDirs) {
        if (isInside(file.path, mod) || !isInside(target, mod)) continue
        if (target === mod || target === join(mod, 'index')) continue
        violations.push({
          rule: 'no-deep-import',
          from,
          spec,
          key: `no-deep-import: ${from} -> ${spec}`
        })
      }
    }
  }
  return violations
}
