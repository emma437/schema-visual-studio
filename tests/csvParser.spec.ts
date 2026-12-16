import { describe, expect, it } from 'vitest'
import { parseCsv, serializeCsv } from '@/core/csvParser'

describe('parseCsv', () => {
  // #1 Happy Path
  it('parses standard CSV with Chinese headers and multiple rows', () => {
    const csv = [
      '展品代碼/id,展品標題/title,展區/galleryZone',
      'EX-01,極光折射立方體,Prism Wing',
      'EX-02,回聲地平線,Sound Atrium',
    ].join('\n')

    const result = parseCsv(csv)

    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])
    expect(result.headers).toEqual(['展品代碼/id', '展品標題/title', '展區/galleryZone'])
    expect(result.rows).toEqual([
      {
        lineNumber: 2,
        values: {
          '展品代碼/id': 'EX-01',
          '展品標題/title': '極光折射立方體',
          '展區/galleryZone': 'Prism Wing',
        },
      },
      {
        lineNumber: 3,
        values: {
          '展品代碼/id': 'EX-02',
          '展品標題/title': '回聲地平線',
          '展區/galleryZone': 'Sound Atrium',
        },
      },
    ])
  })

  // #2 Empty or whitespace-only input
  it('returns EMPTY_INPUT error when CSV text is empty or whitespace-only', () => {
    const emptyResult = parseCsv('')
    const spacesResult = parseCsv('   \n  \r\n  ')

    expect(emptyResult.ok).toBe(false)
    expect(emptyResult.errors[0]?.code).toBe('EMPTY_INPUT')

    expect(spacesResult.ok).toBe(false)
    expect(spacesResult.errors[0]?.code).toBe('EMPTY_INPUT')
  })

  // #3 Header-only CSV with no data rows
  it('returns NO_DATA_ROWS error when only header row is provided', () => {
    const result = parseCsv('展品代碼/id,展品標題/title\n   \n')

    expect(result.ok).toBe(false)
    expect(result.rows).toEqual([])
    expect(result.errors[0]?.code).toBe('NO_DATA_ROWS')
  })

  // #4 Empty or duplicate headers
  it('returns INVALID_HEADER error when a header cell is blank', () => {
    const csv = ['id,,galleryZone', 'EX-01,光,Prism Wing'].join('\n')

    const result = parseCsv(csv)

    expect(result.ok).toBe(false)
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'INVALID_HEADER', lineNumber: 1 }),
      ]),
    )
  })

  it('returns DUPLICATE_HEADER error when header names repeat', () => {
    const csv = ['id,title,id', 'EX-01,極光,EX-02'].join('\n')

    const result = parseCsv(csv)

    expect(result.ok).toBe(false)
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'DUPLICATE_HEADER', lineNumber: 1 }),
      ]),
    )
  })

  // #5 Column count mismatch
  it('returns COLUMN_COUNT_MISMATCH with exact lineNumber when a row has extra or missing columns', () => {
    const csv = [
      'id,title,zone',
      'EX-01,極光,Prism Wing',
      'EX-02,這句話裡,不小心多打半形逗號,Sound Atrium',
      'EX-03,少了最後一欄',
    ].join('\n')

    const result = parseCsv(csv)

    expect(result.ok).toBe(false)
    expect(result.errors).toHaveLength(2)
    expect(result.errors[0]).toMatchObject({ code: 'COLUMN_COUNT_MISMATCH', lineNumber: 3 })
    expect(result.errors[1]).toMatchObject({ code: 'COLUMN_COUNT_MISMATCH', lineNumber: 4 })
  })

  // #6 Unclosed quote
  it('returns UNCLOSED_QUOTE error with exact lineNumber when double quote is never closed', () => {
    const csv = ['id,title', 'EX-01,"未閉合的標題'].join('\n')

    const result = parseCsv(csv)

    expect(result.ok).toBe(false)
    expect(result.errors[0]).toMatchObject({ code: 'UNCLOSED_QUOTE', lineNumber: 2 })
  })

  // #7 RFC 4180 quoted fields (commas, Chinese punctuation, escaped quotes, multiline)
  it('parses quoted fields containing commas, Chinese punctuation, escaped quotes, and newlines', () => {
    const csv = [
      'id,description,cta',
      'EX-01,"包含半形, 逗號與中文標點。、; 以及 ""引號""\n還有跨行說明",開始導覽',
    ].join('\n')

    const result = parseCsv(csv)

    expect(result.ok).toBe(true)
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]?.values['description']).toBe(
      '包含半形, 逗號與中文標點。、; 以及 "引號"\n還有跨行說明',
    )
    expect(result.rows[0]?.values['cta']).toBe('開始導覽')
  })

  // #8 Excel UTF-8 BOM and Windows CRLF
  it('strips leading UTF-8 BOM and normalizes Windows CRLF line endings', () => {
    const csv = '\uFEFFid,title\r\nEX-01,極光\r\nEX-02,回聲\r\n'

    const result = parseCsv(csv)

    expect(result.ok).toBe(true)
    expect(result.headers).toEqual(['id', 'title'])
    expect(result.rows).toHaveLength(2)
    expect(result.rows[0]?.values['id']).toBe('EX-01')
  })

  // #9 Blank lines skipped while preserving real spreadsheet lineNumber
  it('skips blank lines in the middle while preserving accurate 1-based line numbers', () => {
    const csv = [
      'id,title',
      'EX-01,極光',
      '',
      '   ',
      'EX-02,回聲',
      '',
    ].join('\n')

    const result = parseCsv(csv)

    expect(result.ok).toBe(true)
    expect(result.rows).toHaveLength(2)
    expect(result.rows[0]?.lineNumber).toBe(2)
    expect(result.rows[1]?.lineNumber).toBe(5)
  })

  // #10 & #11 Empty data cells allowed; headers trimmed while data cell whitespace preserved (Option B)
  it('allows empty data cells as empty strings and trims headers without altering data cell whitespace', () => {
    const csv = [
      ' 展品代碼/id , 副標題/subtitle , 展區/galleryZone ',
      ' EX-01 ,,Prism Wing ',
    ].join('\n')

    const result = parseCsv(csv)

    expect(result.ok).toBe(true)
    expect(result.headers).toEqual(['展品代碼/id', '副標題/subtitle', '展區/galleryZone'])
    expect(result.rows[0]?.values).toEqual({
      '展品代碼/id': ' EX-01 ',
      '副標題/subtitle': '',
      '展區/galleryZone': 'Prism Wing ',
    })
  })

  // #12 & #13 RFC 4180 serialization round-trip & Excel BOM/CRLF
  it('serializes rows with RFC 4180 escaping and round-trips through parseCsv', () => {
    const headers = ['id', 'title', 'description']
    const rows = [
      {
        lineNumber: 2,
        values: {
          id: 'EX-01',
          title: '極光, "折射" 立方體',
          description: '第一行說明\n第二行說明',
        },
      },
    ]

    const serialized = serializeCsv(headers, rows)
    const reparsed = parseCsv(serialized)

    expect(reparsed.ok).toBe(true)
    expect(reparsed.headers).toEqual(headers)
    expect(reparsed.rows[0]?.values).toEqual(rows[0]?.values)
  })

  it('supports UTF-8 BOM and CRLF line endings for Excel export', () => {
    const serialized = serializeCsv(
      ['展品代碼/id', '展品標題/title'],
      [{ lineNumber: 2, values: { '展品代碼/id': 'EX-01', '展品標題/title': '極光' } }],
      { includeBom: true, lineEnding: '\r\n' },
    )

    expect(serialized.startsWith('\uFEFF')).toBe(true)
    expect(serialized).toBe('\uFEFF展品代碼/id,展品標題/title\r\nEX-01,極光')
  })
})
