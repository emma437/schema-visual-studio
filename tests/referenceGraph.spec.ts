import { describe, expect, it } from 'vitest'
import {
  buildReferenceGraph,
  getBlockFieldKeys,
  getFieldsForSlot,
  getPagesForField,
  getReferencesForField,
  isSlotHighlighted,
} from '@/core/referenceGraph'
import { exhibitionDemoPreset } from '@/presets/exhibitionDemo'
import { storyDemoPreset } from '@/presets/storyDemo'

describe('referenceGraph', () => {
  it('extracts all field keys from every PreviewBlock variant', () => {
    expect(getBlockFieldKeys({ type: 'header', slotId: 's1', fieldKey: 'title' })).toEqual(['title'])
    expect(
      getBlockFieldKeys({ type: 'banner', slotId: 's2', fieldKey: 'subtitle', badgeKey: 'id' }),
    ).toEqual(['subtitle', 'id'])
    expect(getBlockFieldKeys({ type: 'banner', slotId: 's3', fieldKey: 'subtitle' })).toEqual([
      'subtitle',
    ])
    expect(
      getBlockFieldKeys({
        type: 'card',
        slotId: 's4',
        titleKey: 'title',
        subtitleKey: 'subtitle',
      }),
    ).toEqual(['title', 'subtitle'])
    expect(getBlockFieldKeys({ type: 'card', slotId: 's5', titleKey: 'title' })).toEqual(['title'])
    expect(
      getBlockFieldKeys({ type: 'bodyText', slotId: 's6', fieldKey: 'description' }),
    ).toEqual(['description'])
    expect(
      getBlockFieldKeys({ type: 'actionButton', slotId: 's7', labelKey: 'ctaLabel' }),
    ).toEqual(['ctaLabel'])
  })

  it('builds bidirectional field <-> slot index for exhibitionDemoPreset', () => {
    const graph = buildReferenceGraph(exhibitionDemoPreset.pages, exhibitionDemoPreset.fields)

    const titleRefs = getReferencesForField(graph, 'title')
    expect(titleRefs.map((ref) => ref.slotId)).toEqual([
      'home-header',
      'home-card-title',
      'detail-header-title',
    ])
    expect(getPagesForField(graph, 'title')).toEqual(['home', 'detail'])

    expect(getFieldsForSlot(graph, 'home-card-title')).toEqual(['title', 'subtitle'])
    expect(getFieldsForSlot(graph, 'detail-banner-title')).toEqual(['subtitle', 'galleryZone'])

    expect(graph.sharedFieldKeys).toEqual(expect.arrayContaining(['title', 'subtitle']))
    expect(graph.orphanFieldKeys).toEqual([])
  })

  it('builds bidirectional index for storyDemoPreset and identifies cross-page chapterTitle', () => {
    const graph = buildReferenceGraph(storyDemoPreset.pages, storyDemoPreset.fields)

    expect(getPagesForField(graph, 'chapterTitle')).toEqual(['chapters', 'reader'])
    expect(getReferencesForField(graph, 'chapterTitle')).toHaveLength(5)
    expect(graph.sharedFieldKeys).toEqual(expect.arrayContaining(['chapterTitle', 'moodTag']))
    expect(graph.orphanFieldKeys).toEqual([])
  })

  it('detects orphan fields that are not bound to any preview block', () => {
    const graph = buildReferenceGraph(exhibitionDemoPreset.pages, [
      ...exhibitionDemoPreset.fields,
      {
        key: 'internalNote',
        csvHeader: '內部備註/internalNote',
        label: '內部備註',
        description: '不顯示於手機畫面的欄位',
        required: false,
        bindings: [],
      },
    ])

    expect(graph.orphanFieldKeys).toEqual(['internalNote'])
    expect(getReferencesForField(graph, 'internalNote')).toEqual([])
    expect(getPagesForField(graph, 'internalNote')).toEqual([])
  })

  it('evaluates slot highlight state accurately for selected fields', () => {
    const graph = buildReferenceGraph(exhibitionDemoPreset.pages)

    expect(isSlotHighlighted(graph, 'home-card-title', 'subtitle')).toBe(true)
    expect(isSlotHighlighted(graph, 'detail-banner-title', 'galleryZone')).toBe(true)
    expect(isSlotHighlighted(graph, 'detail-action-btn', 'title')).toBe(false)
    expect(isSlotHighlighted(graph, 'home-card-title', null)).toBe(false)
    expect(isSlotHighlighted(graph, 'non-existent-slot', 'title')).toBe(false)
  })
})
