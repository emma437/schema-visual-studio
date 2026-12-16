import type { z } from 'zod'

/** 單一欄位在多頁面手機預覽中的視覺對應位置 */
export interface UiSlotBinding {
  pageId: string
  pageLabel: string
  slotId: string
  slotLabel: string
  highlightRect?: {
    top: string
    left: string
    width: string
    height: string
  }
}

/** 欄位規格定義（驅動左側表單、說明提示與跨頁引用綁定） */
export interface FieldDefinition {
  key: string
  csvHeader: string
  label: string
  description: string
  required: boolean
  bindings: UiSlotBinding[]
}

/** 右側可互動動態手機預覽之真實 Vue 元件區塊（Discriminated Union） */
export type PreviewBlock =
  | { type: 'header'; slotId: string; fieldKey: string }
  | { type: 'banner'; slotId: string; fieldKey: string; badgeKey?: string }
  | { type: 'card'; slotId: string; titleKey: string; subtitleKey?: string }
  | { type: 'bodyText'; slotId: string; fieldKey: string }
  | { type: 'actionButton'; slotId: string; labelKey: string }

export interface PreviewPage {
  id: string
  title: string
  blocks: PreviewBlock[]
}

/** 結構化驗證錯誤（可精準定位列號與欄位） */
export interface FieldValidationIssue {
  /** 0-based 資料列索引（UI 顯示 +2 對應試算表列號） */
  rowIndex: number
  /** 1-based 試算表實體列號（若跳過空白列則與 rowIndex + 2 不同） */
  lineNumber?: number
  fieldKey: string
  csvHeader: string
  message: string
}

/** 通用驗證結果（泛型示範） */
export interface ValidationResult<TData> {
  valid: boolean
  data: TData[]
  issues: FieldValidationIssue[]
}

/** 可插拔 Preset 介面（核心引擎與業務完全解耦） */
export interface StudioPreset<TSchema extends z.ZodTypeAny = z.ZodTypeAny> {
  id: string
  name: string
  description: string
  schema: TSchema
  fields: FieldDefinition[]
  pages: PreviewPage[]
  sampleValidCsv: string
  sampleInvalidCsv: string
  toExportJson(
    rows: Array<z.infer<TSchema>>,
    baseConfig?: Record<string, unknown>,
  ): Record<string, unknown>
}
