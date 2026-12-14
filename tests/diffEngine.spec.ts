import { describe, expect, it } from 'vitest'
import { diffJson } from '@/core/diffEngine'

describe('diffEngine', () => {
  it('returns hasChanges=false and empty entries for identical JSON structures', () => {
    const snapshot = {
      preset: 'exhibition-guide',
      schemaVersion: '1.0.0',
      exhibits: [{ id: 'EX-01', title: '極光折射立方體' }],
    }

    const result = diffJson(snapshot, structuredClone(snapshot))

    expect(result.hasChanges).toBe(false)
    expect(result.addedCount).toBe(0)
    expect(result.removedCount).toBe(0)
    expect(result.changedCount).toBe(0)
    expect(result.entries).toEqual([])
  })

  it('detects added, removed, and changed nested object properties', () => {
    const before = {
      preset: 'exhibition-guide',
      meta: { author: 'PM', version: 1 },
      deprecatedFlag: true,
    }
    const after = {
      preset: 'exhibition-guide',
      meta: { author: 'PM', version: 2, published: true },
    }

    const result = diffJson(before, after)

    expect(result.hasChanges).toBe(true)
    expect(result.changedCount).toBe(1)
    expect(result.addedCount).toBe(1)
    expect(result.removedCount).toBe(1)
    expect(result.entries).toEqual(
      expect.arrayContaining([
        { path: 'meta.version', kind: 'changed', before: 1, after: 2 },
        { path: 'meta.published', kind: 'added', after: true },
        { path: 'deprecatedFlag', kind: 'removed', before: true },
      ]),
    )
  })

  it('detects array element changes, additions, and removals by index path', () => {
    const before = {
      exhibits: [
        { id: 'EX-01', title: '舊標題' },
        { id: 'EX-02', title: '回聲地平線' },
      ],
    }
    const after = {
      exhibits: [
        { id: 'EX-01', title: '新標題' },
        { id: 'EX-02', title: '回聲地平線' },
        { id: 'EX-03', title: '新增展品' },
      ],
    }

    const result = diffJson(before, after)

    expect(result.hasChanges).toBe(true)
    expect(result.changedCount).toBe(1)
    expect(result.addedCount).toBe(1)
    expect(result.removedCount).toBe(0)
    expect(result.entries).toEqual([
      { path: 'exhibits[0].title', kind: 'changed', before: '舊標題', after: '新標題' },
      { path: 'exhibits[2]', kind: 'added', after: { id: 'EX-03', title: '新增展品' } },
    ])

    const shrunk = diffJson(after, before)
    expect(shrunk.removedCount).toBe(1)
    expect(shrunk.entries).toEqual(
      expect.arrayContaining([
        { path: 'exhibits[2]', kind: 'removed', before: { id: 'EX-03', title: '新增展品' } },
      ]),
    )
  })

  it('handles root-level or type-mismatch replacements cleanly', () => {
    const result = diffJson({ items: [1, 2] }, { items: 'not-an-array' })

    expect(result.hasChanges).toBe(true)
    expect(result.changedCount).toBe(1)
    expect(result.entries).toEqual([
      { path: 'items', kind: 'changed', before: [1, 2], after: 'not-an-array' },
    ])

    const rootResult = diffJson('before', 'after')
    expect(rootResult.entries).toEqual([
      { path: '(root)', kind: 'changed', before: 'before', after: 'after' },
    ])
  })
})
