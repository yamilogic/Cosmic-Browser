import { describe, expect, it } from 'vitest'
import { extractSpecifiers, findViolations, type SourceFile } from './helpers/boundaries'

/** Proves the checker itself works, using in-memory files (no disk). */
const ROOT = '/virtual/src'
const f = (path: string, text: string): SourceFile => ({ path: `${ROOT}/${path}`, text })

describe('extractSpecifiers', () => {
  it('finds static, type, re-export, dynamic and require specifiers (also multi-line)', () => {
    const text = `
      import a from './a'
      import type { B } from "../b"
      import {
        c,
        d
      } from '../../c'
      export * from './e'
      export { g } from './g'
      const h = await import('./h')
      const i = require('./i')
      import 'side-effect'
    `
    expect(extractSpecifiers(text).sort()).toEqual(
      ['./a', '../b', '../../c', './e', './g', './h', './i', 'side-effect'].sort()
    )
  })
})

describe('layer-direction', () => {
  it('allows main -> shared, renderer -> shared, preload -> shared', () => {
    const files = [
      f('main/a.ts', `import x from '../shared/x'`),
      f('renderer/src/b.tsx', `import x from '../../shared/x'`),
      f('preload/c.ts', `import x from '../shared/x'`)
    ]
    expect(findViolations(files, ROOT, [])).toEqual([])
  })

  it('flags renderer -> main, main -> renderer, shared -> main and preload -> main', () => {
    const files = [
      f('renderer/src/a.tsx', `import x from '../../main/store'`),
      f('main/b.ts', `import x from '../renderer/src/ui'`),
      f('shared/c.ts', `import x from '../main/store'`),
      f('preload/d.ts', `import x from '../main/store'`)
    ]
    const v = findViolations(files, ROOT, [])
    expect(v.map((x) => x.rule)).toEqual(['layer-direction', 'layer-direction', 'layer-direction', 'layer-direction'])
  })

  it('resolves @shared and @renderer aliases and ignores packages', () => {
    const files = [
      f('main/a.ts', `import x from '@shared/x'; import e from 'electron'`),
      f('main/b.ts', `import x from '@renderer/components/Foo'`)
    ]
    const v = findViolations(files, ROOT, [])
    expect(v).toHaveLength(1)
    expect(v[0].from).toBe('main/b.ts')
  })
})

describe('no-deep-import', () => {
  const mod = `${ROOT}/main/platforms/slack`

  it('allows importing a module through its index, and any import from inside the module', () => {
    const files = [
      f('main/dashboard/sync.ts', `import { suite } from '../platforms/slack'`),
      f('main/dashboard/sync2.ts', `import { suite } from '../platforms/slack/index'`),
      f('main/platforms/slack/suite.ts', `import { read } from './reader/read'`)
    ]
    expect(findViolations(files, ROOT, [mod])).toEqual([])
  })

  it('flags an outside import of a module internal', () => {
    const files = [f('main/dashboard/sync.ts', `import { read } from '../platforms/slack/reader/read'`)]
    const v = findViolations(files, ROOT, [mod])
    expect(v).toHaveLength(1)
    expect(v[0]).toMatchObject({ rule: 'no-deep-import', from: 'main/dashboard/sync.ts' })
  })

  it('does not confuse a sibling folder with a similar name', () => {
    const files = [f('main/dashboard/sync.ts', `import { x } from '../platforms/slack-legacy/x'`)]
    expect(findViolations(files, ROOT, [mod])).toEqual([])
  })
})
