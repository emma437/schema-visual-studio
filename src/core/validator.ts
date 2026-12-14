import type { z } from 'zod'
import type { ParsedCsvRow } from '@/core/csvParser'
import type {
  FieldDefinition,
  FieldValidationIssue,
  StudioPreset,
  ValidationResult,
} from '@/core/types'

/**
 * Check which required preset fields are missing from the parsed CSV header row.
 */
export function validateCsvHeaders<TSchema extends z.ZodTypeAny>(
  headers: string[],
  preset: StudioPreset<TSchema>,
): FieldDefinition[] {
  const headerSet = new Set(headers.map((header) => header.trim()))
  return preset.fields.filter((field) => field.required && !headerSet.has(field.csvHeader))
}

/**
 * Map a single ParsedCsvRow (keyed by csvHeader) into a plain object keyed by field.key.
 */
function mapCsvRowToRecord(
  row: ParsedCsvRow,
  fields: FieldDefinition[],
): Record<string, string> {
  const record: Record<string, string> = {}
  for (const field of fields) {
    record[field.key] = row.values[field.csvHeader] ?? ''
  }
  return record
}

/**
 * Validate parsed CSV rows against a StudioPreset's Zod schema.
 * Valid rows are preserved in `data` so live preview can still render them,
 * while invalid fields produce structured issues with rowIndex, lineNumber, fieldKey, and csvHeader.
 */
export function validateRows<TSchema extends z.ZodTypeAny>(
  rows: ParsedCsvRow[],
  preset: StudioPreset<TSchema>,
): ValidationResult<z.infer<TSchema>> {
  const fieldByKey = new Map<string, FieldDefinition>(
    preset.fields.map((field) => [field.key, field]),
  )

  const data: Array<z.infer<TSchema>> = []
  const issues: FieldValidationIssue[] = []

  rows.forEach((row, rowIndex) => {
    const record = mapCsvRowToRecord(row, preset.fields)
    const parsed = preset.schema.safeParse(record)

    if (parsed.success) {
      data.push(parsed.data)
      return
    }

    for (const issue of parsed.error.issues) {
      const fieldKey = String(issue.path[0] ?? '')
      const fieldDef = fieldByKey.get(fieldKey)
      issues.push({
        rowIndex,
        lineNumber: row.lineNumber,
        fieldKey,
        csvHeader: fieldDef?.csvHeader ?? fieldKey,
        message: issue.message,
      })
    }
  })

  return {
    valid: issues.length === 0,
    data,
    issues,
  }
}

/**
 * Generate a structured prompt from validation issues so PMs or developers
 * can copy-paste it to an AI assistant to fix invalid CSV cells.
 */
export function buildAiFixPrompt<TSchema extends z.ZodTypeAny>(
  issues: FieldValidationIssue[],
  preset: StudioPreset<TSchema>,
): string {
  if (issues.length === 0) return ''

  const fieldLabelMap = new Map<string, string>(
    preset.fields.map((field) => [field.key, field.label]),
  )

  const lines = issues.map((issue, idx) => {
    const lineNo = issue.lineNumber ?? issue.rowIndex + 2
    const label = fieldLabelMap.get(issue.fieldKey) ?? issue.fieldKey
    return `${idx + 1}. 第 ${lineNo} 列｜欄位「${label}」(${issue.csvHeader} / ${issue.fieldKey})：${issue.message}`
  })

  return [
    `請協助修正「${preset.name}」的 CSV 設定資料，共發現 ${issues.length} 項驗證錯誤：`,
    '',
    ...lines,
    '',
    '請依據上述限制提供修正後的欄位內容（保留原始 CSV 標頭與列序）。',
  ].join('\n')
}
