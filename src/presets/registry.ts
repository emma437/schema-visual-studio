import type { StudioPreset } from '@/core/types'
import { exhibitionDemoPreset } from './exhibitionDemo'
import { storyDemoPreset } from './storyDemo'

export type AnyStudioPreset = StudioPreset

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
