import { describe, expect, it } from 'vitest'
import { parseCsv } from '@/core/csvParser'
import { buildAiFixPrompt, validateCsvHeaders, validateRows } from '@/core/validator'
import { exhibitionDemoPreset } from '@/presets/exhibitionDemo'
import { buildExportJson } from '@/presets/registry'
import { storyDemoPreset } from '@/presets/storyDemo'

describe('validator', () => {
  it('validates exhibitionDemoPreset.sampleValidCsv with zero issues', () => {
    const parsed = parseCsv(exhibitionDemoPreset.sampleValidCsv)
    expect(parsed.ok).toBe(true)

    const result = validateRows(parsed.rows, exhibitionDemoPreset)

    expect(result.valid).toBe(true)
    expect(result.issues).toEqual([])
    expect(result.data).toHaveLength(2)
    expect(result.data[0]?.id).toBe('EX-01')
    expect(result.data[0]?.galleryZone).toBe('Prism Wing')
    expect(result.data[1]?.id).toBe('EX-02')
  })

  it('validates storyDemoPreset.sampleValidCsv with zero issues', () => {
    const parsed = parseCsv(storyDemoPreset.sampleValidCsv)
    expect(parsed.ok).toBe(true)

    const result = validateRows(parsed.rows, storyDemoPreset)

    expect(result.valid).toBe(true)
    expect(result.issues).toEqual([])
    expect(result.data).toHaveLength(2)
    expect(result.data[0]?.chapterCode).toBe('CH-01')
    expect(result.data[0]?.moodTag).toBe('Mystery')
  })

  it('reports exact fieldKey, csvHeader, rowIndex, and message for exhibitionDemoPreset.sampleInvalidCsv', () => {
    const parsed = parseCsv(exhibitionDemoPreset.sampleInvalidCsv)
    expect(parsed.ok).toBe(true)

    const result = validateRows(parsed.rows, exhibitionDemoPreset)

    expect(result.valid).toBe(false)
    expect(result.data).toEqual([])
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rowIndex: 0,
          lineNumber: 2,
          fieldKey: 'title',
          csvHeader: '展品標題/title',
        }),
        expect.objectContaining({
          rowIndex: 0,
          lineNumber: 2,
          fieldKey: 'subtitle',
          csvHeader: '副標題/subtitle',
        }),
        expect.objectContaining({
          rowIndex: 0,
          lineNumber: 2,
          fieldKey: 'galleryZone',
          csvHeader: '展區/galleryZone',
        }),
        expect.objectContaining({
          rowIndex: 0,
          lineNumber: 2,
          fieldKey: 'description',
          csvHeader: '導覽內文/description',
        }),
        expect.objectContaining({
          rowIndex: 0,
          lineNumber: 2,
          fieldKey: 'ctaLabel',
          csvHeader: '按鈕文字/ctaLabel',
        }),
      ]),
    )
  })

  it('reports exact field issues for storyDemoPreset.sampleInvalidCsv', () => {
    const parsed = parseCsv(storyDemoPreset.sampleInvalidCsv)
    expect(parsed.ok).toBe(true)

    const result = validateRows(parsed.rows, storyDemoPreset)

    expect(result.valid).toBe(false)
    const keys = result.issues.map((issue) => issue.fieldKey)
    expect(keys).toEqual(
      expect.arrayContaining(['chapterTitle', 'moodTag', 'narrative', 'choiceText']),
    )
  })

  it('keeps valid rows in data when mixed with invalid rows and preserves skipped-line lineNumber', () => {
    const csv = [
      '展品代碼/id,展品標題/title,副標題/subtitle,展區/galleryZone,導覽內文/description,按鈕文字/ctaLabel',
      'EX-01,極光折射立方體,以三稜鏡與慢速光束構築的沉浸空間,Prism Wing,作品透過九組懸吊光學玻璃將自然光分解為緩慢移動的色帶。,播放語音導覽',
      '',
      'EX-02,,副標題長度足夠,North Hall,這是一段導覽內文說明。,開始',
    ].join('\n')

    const parsed = parseCsv(csv)
    expect(parsed.ok).toBe(true)

    const result = validateRows(parsed.rows, exhibitionDemoPreset)

    expect(result.valid).toBe(false)
    expect(result.data).toHaveLength(1)
    expect(result.data[0]?.id).toBe('EX-01')
    expect(result.issues).toHaveLength(1)
    expect(result.issues[0]).toMatchObject({
      rowIndex: 1,
      lineNumber: 4,
      fieldKey: 'title',
      csvHeader: '展品標題/title',
    })
  })

  it('detects missing required CSV headers against preset fields', () => {
    const headers = ['展品代碼/id', '展品標題/title']
    const missing = validateCsvHeaders(headers, exhibitionDemoPreset)

    expect(missing.map((field) => field.key)).toEqual([
      'subtitle',
      'galleryZone',
      'description',
      'ctaLabel',
    ])
  })

  it('returns empty string from buildAiFixPrompt when there are no issues', () => {
    expect(buildAiFixPrompt([], exhibitionDemoPreset)).toBe('')
  })

  it('builds a structured AI fix prompt listing row number, header, field key, and error message', () => {
    const parsed = parseCsv(exhibitionDemoPreset.sampleInvalidCsv)
    const result = validateRows(parsed.rows, exhibitionDemoPreset)

    const prompt = buildAiFixPrompt(result.issues, exhibitionDemoPreset)

    expect(prompt).toContain(exhibitionDemoPreset.name)
    expect(prompt).toContain('第 2 列')
    expect(prompt).toContain('展區/galleryZone')
    expect(prompt).toContain('galleryZone')
    expect(prompt).toContain('North Hall / Prism Wing / Sound Atrium')
  })

  it('preserves singleton baseConfig fields while updating collection rows in buildExportJson', () => {
    const parsed = parseCsv(exhibitionDemoPreset.sampleValidCsv)
    const baseConfig = {
      theme: { accent: '#D97706' },
      layout: { homeTitle: '當代光影特展' },
      exhibits: [{ id: 'OLD-01' }],
    }

    const exported = buildExportJson(exhibitionDemoPreset, parsed.rows, baseConfig)

    expect(exported['theme']).toEqual({ accent: '#D97706' })
    expect(exported['layout']).toEqual({ homeTitle: '當代光影特展' })
    expect(exported['preset']).toBe('exhibition-guide')
    expect(Array.isArray(exported['exhibits'])).toBe(true)
    expect((exported['exhibits'] as Array<{ id: string }>)[0]?.id).toBe('EX-01')
  })
})
