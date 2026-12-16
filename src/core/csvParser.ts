export type CsvParseErrorCode =
  | 'EMPTY_INPUT'
  | 'NO_DATA_ROWS'
  | 'INVALID_HEADER'
  | 'DUPLICATE_HEADER'
  | 'COLUMN_COUNT_MISMATCH'
  | 'UNCLOSED_QUOTE'

export interface CsvParseError {
  code: CsvParseErrorCode
  /** 1-based spreadsheet line number */
  lineNumber: number
  message: string
}

export interface ParsedCsvRow {
  /** 1-based spreadsheet line number */
  lineNumber: number
  /** Header-to-raw-cell map (data cells preserved without auto-trimming) */
  values: Record<string, string>
}

export interface CsvParseResult {
  ok: boolean
  headers: string[]
  rows: ParsedCsvRow[]
  errors: CsvParseError[]
}

interface RawCsvRecord {
  lineNumber: number
  cells: string[]
}

interface TokenizeResult {
  records: RawCsvRecord[]
  error: CsvParseError | null
}

function normalizeCsvInput(rawText: string): string {
  const withoutBom = rawText.startsWith('\uFEFF') ? rawText.slice(1) : rawText
  return withoutBom.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
}

function tokenizeCsv(normalized: string): TokenizeResult {
  const records: RawCsvRecord[] = []
  let currentCells: string[] = []
  let currentField = ''
  let inQuotes = false
  let fieldStartedWithQuote = false
  let currentLine = 1
  let recordStartLine = 1
  let quoteStartLine = 1

  const flushRecord = (): void => {
    const isBlankLine =
      currentCells.length === 0 && !fieldStartedWithQuote && currentField.trim().length === 0

    if (!isBlankLine) {
      currentCells.push(currentField)
      records.push({
        lineNumber: recordStartLine,
        cells: currentCells,
      })
    }

    currentCells = []
    currentField = ''
    fieldStartedWithQuote = false
  }

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i]
    if (ch === undefined) continue

    if (inQuotes) {
      if (ch === '"') {
        const next = normalized[i + 1]
        if (next === '"') {
          currentField += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        if (ch === '\n') {
          currentLine += 1
        }
        currentField += ch
      }
      continue
    }

    if (currentCells.length === 0 && currentField.length === 0 && !fieldStartedWithQuote) {
      recordStartLine = currentLine
    }

    if (ch === '"' && currentField.length === 0) {
      inQuotes = true
      fieldStartedWithQuote = true
      quoteStartLine = currentLine
      continue
    }

    if (ch === ',') {
      currentCells.push(currentField)
      currentField = ''
      fieldStartedWithQuote = false
      continue
    }

    if (ch === '\n') {
      flushRecord()
      currentLine += 1
      recordStartLine = currentLine
      continue
    }

    currentField += ch
  }

  if (inQuotes) {
    return {
      records: [],
      error: {
        code: 'UNCLOSED_QUOTE',
        lineNumber: quoteStartLine,
        message: `第 ${quoteStartLine} 列的雙引號未閉合，請檢查欄位引號配對`,
      },
    }
  }

  flushRecord()
  return { records, error: null }
}

function validateHeaders(headerRecord: RawCsvRecord): {
  headers: string[]
  errors: CsvParseError[]
} {
  const headers = headerRecord.cells.map((cell) => cell.trim())
  const errors: CsvParseError[] = []
  const seen = new Set<string>()

  headers.forEach((header, index) => {
    if (header.length === 0) {
      errors.push({
        code: 'INVALID_HEADER',
        lineNumber: headerRecord.lineNumber,
        message: `第 ${headerRecord.lineNumber} 列第 ${index + 1} 欄標頭不可為空白`,
      })
      return
    }

    if (seen.has(header)) {
      errors.push({
        code: 'DUPLICATE_HEADER',
        lineNumber: headerRecord.lineNumber,
        message: `第 ${headerRecord.lineNumber} 列出現重複標頭「${header}」`,
      })
      return
    }

    seen.add(header)
  })

  return { headers, errors }
}

export interface SerializeCsvOptions {
  /** Prepend UTF-8 BOM (\uFEFF) so Microsoft Excel opens UTF-8 Chinese text cleanly */
  includeBom?: boolean
  lineEnding?: '\n' | '\r\n'
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

/**
 * Serialize headers and rows back into an RFC 4180 CSV string.
 */
export function serializeCsv(
  headers: string[],
  rows: ParsedCsvRow[],
  options: SerializeCsvOptions = {},
): string {
  const lineEnding = options.lineEnding ?? '\n'
  const headerLine = headers.map((header) => escapeCsvCell(header)).join(',')
  const dataLines = rows.map((row) =>
    headers.map((header) => escapeCsvCell(row.values[header] ?? '')).join(','),
  )
  const content = [headerLine, ...dataLines].join(lineEnding)
  return options.includeBom ? `\uFEFF${content}` : content
}

/**
 * Pure TypeScript RFC 4180 CSV parser with strict structural error reporting.
 * - Strips UTF-8 BOM and normalizes CRLF/CR line endings
 * - Trims header names, preserves raw data cell strings (empty cells allowed)
 * - Skips blank lines while retaining accurate 1-based spreadsheet line numbers
 */
export function parseCsv(rawText: string): CsvParseResult {
  const normalized = normalizeCsvInput(rawText)

  if (normalized.trim().length === 0) {
    return {
      ok: false,
      headers: [],
      rows: [],
      errors: [
        {
          code: 'EMPTY_INPUT',
          lineNumber: 1,
          message: 'CSV 內容為空，請貼上或匯入包含標頭與資料的內容',
        },
      ],
    }
  }

  const tokenized = tokenizeCsv(normalized)
  if (tokenized.error) {
    return {
      ok: false,
      headers: [],
      rows: [],
      errors: [tokenized.error],
    }
  }

  const headerRecord = tokenized.records[0]
  if (!headerRecord) {
    return {
      ok: false,
      headers: [],
      rows: [],
      errors: [
        {
          code: 'EMPTY_INPUT',
          lineNumber: 1,
          message: 'CSV 內容為空，找不到標頭列',
        },
      ],
    }
  }

  const { headers, errors: headerErrors } = validateHeaders(headerRecord)
  if (headerErrors.length > 0) {
    return {
      ok: false,
      headers,
      rows: [],
      errors: headerErrors,
    }
  }

  const dataRecords = tokenized.records.slice(1)
  if (dataRecords.length === 0) {
    return {
      ok: false,
      headers,
      rows: [],
      errors: [
        {
          code: 'NO_DATA_ROWS',
          lineNumber: headerRecord.lineNumber,
          message: 'CSV 僅包含標頭列，至少需要一筆資料列',
        },
      ],
    }
  }

  const rows: ParsedCsvRow[] = []
  const rowErrors: CsvParseError[] = []

  for (const record of dataRecords) {
    if (record.cells.length !== headers.length) {
      rowErrors.push({
        code: 'COLUMN_COUNT_MISMATCH',
        lineNumber: record.lineNumber,
        message: `第 ${record.lineNumber} 列欄位數不符：預期 ${headers.length} 欄，實際為 ${record.cells.length} 欄`,
      })
      continue
    }

    const values: Record<string, string> = {}
    headers.forEach((header, idx) => {
      values[header] = record.cells[idx] ?? ''
    })

    rows.push({
      lineNumber: record.lineNumber,
      values,
    })
  }

  return {
    ok: rowErrors.length === 0,
    headers,
    rows,
    errors: rowErrors,
  }
}
