import type { FieldDefinition, PreviewBlock, PreviewPage } from '@/core/types'

export interface SlotReference {
  pageId: string
  pageTitle: string
  slotId: string
  blockType: PreviewBlock['type']
}

export interface ReferenceGraph {
  fieldToSlots: Record<string, SlotReference[]>
  slotToFields: Record<string, string[]>
  sharedFieldKeys: string[]
  orphanFieldKeys: string[]
}

/**
 * Extract all field keys referenced by a PreviewBlock discriminated union.
 */
export function getBlockFieldKeys(block: PreviewBlock): string[] {
  switch (block.type) {
    case 'header':
    case 'bodyText':
      return [block.fieldKey]
    case 'banner':
      return block.badgeKey ? [block.fieldKey, block.badgeKey] : [block.fieldKey]
    case 'card':
      return block.subtitleKey ? [block.titleKey, block.subtitleKey] : [block.titleKey]
    case 'actionButton':
      return [block.labelKey]
  }
}

/**
 * Build a bidirectional reference graph between schema field keys and mobile preview slots.
 */
export function buildReferenceGraph(
  pages: PreviewPage[],
  fields: FieldDefinition[] = [],
): ReferenceGraph {
  const fieldToSlots: Record<string, SlotReference[]> = {}
  const slotToFields: Record<string, string[]> = {}

  for (const page of pages) {
    for (const block of page.blocks) {
      const keys = getBlockFieldKeys(block)
      slotToFields[block.slotId] = keys

      for (const fieldKey of keys) {
        const list = fieldToSlots[fieldKey] ?? []
        list.push({
          pageId: page.id,
          pageTitle: page.title,
          slotId: block.slotId,
          blockType: block.type,
        })
        fieldToSlots[fieldKey] = list
      }
    }
  }

  const sharedFieldKeys = Object.entries(fieldToSlots)
    .filter(([, refs]) => refs.length > 1)
    .map(([fieldKey]) => fieldKey)

  const orphanFieldKeys = fields
    .filter((field) => (fieldToSlots[field.key]?.length ?? 0) === 0)
    .map((field) => field.key)

  return {
    fieldToSlots,
    slotToFields,
    sharedFieldKeys,
    orphanFieldKeys,
  }
}

export function getReferencesForField(
  graph: ReferenceGraph,
  fieldKey: string,
): SlotReference[] {
  return graph.fieldToSlots[fieldKey] ?? []
}

export function getFieldsForSlot(graph: ReferenceGraph, slotId: string): string[] {
  return graph.slotToFields[slotId] ?? []
}

export function getPagesForField(graph: ReferenceGraph, fieldKey: string): string[] {
  const refs = getReferencesForField(graph, fieldKey)
  const seen = new Set<string>()
  const pageIds: string[] = []

  for (const ref of refs) {
    if (!seen.has(ref.pageId)) {
      seen.add(ref.pageId)
      pageIds.push(ref.pageId)
    }
  }

  return pageIds
}

export function isSlotHighlighted(
  graph: ReferenceGraph,
  slotId: string,
  selectedFieldKey: string | null,
): boolean {
  if (!selectedFieldKey) return false
  return getFieldsForSlot(graph, slotId).includes(selectedFieldKey)
}
