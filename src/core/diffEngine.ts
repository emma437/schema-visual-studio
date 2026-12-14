export type DiffKind = 'added' | 'removed' | 'changed'

export interface JsonDiffEntry {
  path: string
  kind: DiffKind
  before?: unknown
  after?: unknown
}

export interface JsonDiffResult {
  hasChanges: boolean
  addedCount: number
  removedCount: number
  changedCount: number
  entries: JsonDiffEntry[]
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function collectDiffs(
  before: unknown,
  after: unknown,
  path: string,
  entries: JsonDiffEntry[],
): void {
  if (Object.is(before, after)) return

  if (Array.isArray(before) && Array.isArray(after)) {
    const maxLen = Math.max(before.length, after.length)
    for (let i = 0; i < maxLen; i += 1) {
      const itemPath = `${path}[${i}]`
      if (i >= before.length) {
        entries.push({ path: itemPath, kind: 'added', after: after[i] })
      } else if (i >= after.length) {
        entries.push({ path: itemPath, kind: 'removed', before: before[i] })
      } else {
        collectDiffs(before[i], after[i], itemPath, entries)
      }
    }
    return
  }

  if (isPlainObject(before) && isPlainObject(after)) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)])
    for (const key of keys) {
      const nextPath = path.length > 0 ? `${path}.${key}` : key
      const hasBefore = Object.prototype.hasOwnProperty.call(before, key)
      const hasAfter = Object.prototype.hasOwnProperty.call(after, key)

      if (!hasBefore) {
        entries.push({ path: nextPath, kind: 'added', after: after[key] })
      } else if (!hasAfter) {
        entries.push({ path: nextPath, kind: 'removed', before: before[key] })
      } else {
        collectDiffs(before[key], after[key], nextPath, entries)
      }
    }
    return
  }

  entries.push({
    path: path.length > 0 ? path : '(root)',
    kind: 'changed',
    before,
    after,
  })
}

/**
 * Pure TypeScript recursive JSON diff engine.
 * Reports added, removed, and changed leaf/element paths with summary counts.
 */
export function diffJson(before: unknown, after: unknown): JsonDiffResult {
  const entries: JsonDiffEntry[] = []
  collectDiffs(before, after, '', entries)

  let addedCount = 0
  let removedCount = 0
  let changedCount = 0

  for (const entry of entries) {
    switch (entry.kind) {
      case 'added':
        addedCount += 1
        break
      case 'removed':
        removedCount += 1
        break
      case 'changed':
        changedCount += 1
        break
    }
  }

  return {
    hasChanges: entries.length > 0,
    addedCount,
    removedCount,
    changedCount,
    entries,
  }
}
