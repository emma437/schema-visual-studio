import type { ParsedCsvRow } from '@/core/csvParser'
import { validateRows } from '@/core/validator'
import { exhibitionDemoPreset } from './exhibitionDemo'
import { storyDemoPreset } from './storyDemo'

export type AnyStudioPreset = typeof exhibitionDemoPreset | typeof storyDemoPreset

const presetList: readonly AnyStudioPreset[] = [exhibitionDemoPreset, storyDemoPreset]

const presetMap = new Map<string, AnyStudioPreset>(
  presetList.map((preset) => [preset.id, preset]),
)

export function listPresets(): readonly AnyStudioPreset[] {
  return presetList
}

export function getPresetById(id: string): AnyStudioPreset | undefined {
  return presetMap.get(id)
}

export function getDefaultPreset(): AnyStudioPreset {
  return exhibitionDemoPreset
}

export function buildExportJson(
  preset: AnyStudioPreset,
  rows: ParsedCsvRow[],
  baseConfig?: Record<string, unknown>,
): Record<string, unknown> {
  if (preset.id === exhibitionDemoPreset.id) {
    return exhibitionDemoPreset.toExportJson(
      validateRows(rows, exhibitionDemoPreset).data,
      baseConfig,
    )
  }
  if (preset.id === storyDemoPreset.id) {
    return storyDemoPreset.toExportJson(validateRows(rows, storyDemoPreset).data, baseConfig)
  }
  return {}
}
