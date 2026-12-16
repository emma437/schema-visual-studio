import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { z } from 'zod'
import { type CsvParseError, type ParsedCsvRow, parseCsv, serializeCsv } from '@/core/csvParser'
import { diffJson } from '@/core/diffEngine'
import { buildReferenceGraph } from '@/core/referenceGraph'
import type { FieldValidationIssue } from '@/core/types'
import { buildAiFixPrompt, validateCsvHeaders, validateRows } from '@/core/validator'
import { buildExportJson, getDefaultPreset, getPresetById, listPresets } from '@/presets/registry'

export interface FocusFieldRequest {
  fieldKey: string
  seq: number
}

export const useStudioStore = defineStore('studio', () => {
  const presets = listPresets()
  const defaultPreset = getDefaultPreset()

  const activePresetId = ref<string>(defaultPreset.id)
  const activePageId = ref<string>(defaultPreset.pages[0]?.id ?? 'home')
  const selectedFieldKey = ref<string | null>(defaultPreset.fields[0]?.key ?? null)

  const rawCsvText = ref<string>('')
  const csvHeaders = ref<string[]>([])
  const csvParseErrors = ref<CsvParseError[]>([])
  const editableRows = ref<ParsedCsvRow[]>([])
  const activeRowIndex = ref<number>(0)
  const baseConfig = ref<Record<string, unknown> | null>(null)
  const baseConfigName = ref<string | null>(null)
  const baselineJson = ref<Record<string, unknown>>({})

  let focusSeq = 0
  const focusFieldRequest = ref<FocusFieldRequest | null>(null)

  const activePreset = computed(() => {
    return getPresetById(activePresetId.value) ?? getDefaultPreset()
  })

  const activePage = computed(() => {
    return (
      activePreset.value.pages.find((page) => page.id === activePageId.value) ??
      activePreset.value.pages[0]
    )
  })

  const referenceGraph = computed(() => {
    return buildReferenceGraph(activePreset.value.pages, activePreset.value.fields)
  })

  const missingRequiredHeaders = computed(() => {
    if (csvParseErrors.value.length > 0 || csvHeaders.value.length === 0) return []
    return validateCsvHeaders(csvHeaders.value, activePreset.value)
  })

  const validationResult = computed(() => {
    return validateRows<z.ZodTypeAny>(editableRows.value, activePreset.value)
  })

  const aiFixPrompt = computed(() => {
    return buildAiFixPrompt(validationResult.value.issues, activePreset.value)
  })

  const activeRow = computed<ParsedCsvRow | null>(() => {
    return editableRows.value[activeRowIndex.value] ?? null
  })

  const activeRowIssues = computed<FieldValidationIssue[]>(() => {
    return validationResult.value.issues.filter(
      (issue) => issue.rowIndex === activeRowIndex.value,
    )
  })

  const previewValues = computed<Record<string, string>>(() => {
    const row = activeRow.value
    const result: Record<string, string> = {}
    for (const field of activePreset.value.fields) {
      result[field.key] = row?.values[field.csvHeader] ?? ''
    }
    return result
  })

  const exportedJson = computed<Record<string, unknown>>(() => {
    return buildExportJson(
      activePreset.value,
      editableRows.value,
      baseConfig.value ?? undefined,
    )
  })

  const exportedCsv = computed<string>(() => {
    const headers =
      csvHeaders.value.length > 0
        ? csvHeaders.value
        : activePreset.value.fields.map((field) => field.csvHeader)
    return serializeCsv(headers, editableRows.value, {
      includeBom: true,
      lineEnding: '\r\n',
    })
  })

  const jsonDiff = computed(() => {
    return diffJson(baselineJson.value, exportedJson.value)
  })

  function captureBaseline(): void {
    baselineJson.value = structuredClone(exportedJson.value)
  }

  function importBaseConfig(
    jsonText: string,
    fileName = 'config.json',
  ): { ok: true } | { ok: false; error: string } {
    try {
      const parsed: unknown = JSON.parse(jsonText)
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return { ok: false, error: '基底設定檔必須為 JSON 物件（{ ... }）' }
      }
      const record = parsed as Record<string, unknown>
      baseConfig.value = record
      baseConfigName.value = fileName
      baselineJson.value = structuredClone(record)
      return { ok: true }
    } catch {
      return { ok: false, error: '無法解析 JSON 格式，請確認檔案內容是否正確' }
    }
  }

  function clearBaseConfig(): void {
    baseConfig.value = null
    baseConfigName.value = null
    captureBaseline()
  }

  function importCsv(csvText: string): void {
    rawCsvText.value = csvText
    const parsed = parseCsv(csvText)
    csvHeaders.value = parsed.headers
    csvParseErrors.value = parsed.errors
    editableRows.value = parsed.rows.map((row) => ({
      lineNumber: row.lineNumber,
      values: { ...row.values },
    }))
    activeRowIndex.value = 0
    captureBaseline()
  }

  function loadSampleValidCsv(): void {
    importCsv(activePreset.value.sampleValidCsv)
  }

  function loadSampleInvalidCsv(): void {
    importCsv(activePreset.value.sampleInvalidCsv)
  }

  function selectPreset(presetId: string): void {
    const nextPreset = getPresetById(presetId)
    if (!nextPreset) return
    activePresetId.value = nextPreset.id
    activePageId.value = nextPreset.pages[0]?.id ?? ''
    selectedFieldKey.value = nextPreset.fields[0]?.key ?? null
    baseConfig.value = null
    baseConfigName.value = null
    importCsv(nextPreset.sampleValidCsv)
  }

  function selectPage(pageId: string): void {
    const exists = activePreset.value.pages.some((page) => page.id === pageId)
    if (exists) {
      activePageId.value = pageId
    }
  }

  function selectRow(rowIndex: number): void {
    if (rowIndex >= 0 && rowIndex < editableRows.value.length) {
      activeRowIndex.value = rowIndex
    }
  }

  function selectField(
    fieldKey: string | null,
    options?: { focusInput?: boolean },
  ): void {
    selectedFieldKey.value = fieldKey
    if (!fieldKey) return

    const field = activePreset.value.fields.find((item) => item.key === fieldKey)
    if (field && field.bindings.length > 0) {
      const isBoundToActivePage = field.bindings.some(
        (binding) => binding.pageId === activePageId.value,
      )
      if (!isBoundToActivePage && field.bindings[0]) {
        activePageId.value = field.bindings[0].pageId
      }
    }

    if (options?.focusInput) {
      focusSeq += 1
      focusFieldRequest.value = { fieldKey, seq: focusSeq }
    }
  }

  function updateFieldValue(rowIndex: number, csvHeader: string, value: string): void {
    const targetRow = editableRows.value[rowIndex]
    if (!targetRow) return
    targetRow.values[csvHeader] = value
  }

  function jumpToIssue(issue: FieldValidationIssue): void {
    selectRow(issue.rowIndex)
    selectField(issue.fieldKey, { focusInput: true })
  }

  // Initialize store with default preset's valid sample CSV
  importCsv(defaultPreset.sampleValidCsv)

  return {
    presets,
    activePresetId,
    activePageId,
    selectedFieldKey,
    rawCsvText,
    csvHeaders,
    csvParseErrors,
    editableRows,
    activeRowIndex,
    focusFieldRequest,
    activePreset,
    activePage,
    referenceGraph,
    missingRequiredHeaders,
    validationResult,
    aiFixPrompt,
    activeRow,
    activeRowIssues,
    previewValues,
    baselineJson,
    baseConfig,
    baseConfigName,
    exportedJson,
    exportedCsv,
    jsonDiff,
    captureBaseline,
    importBaseConfig,
    clearBaseConfig,
    importCsv,
    loadSampleValidCsv,
    loadSampleInvalidCsv,
    selectPreset,
    selectPage,
    selectRow,
    selectField,
    updateFieldValue,
    jumpToIssue,
  }
})
