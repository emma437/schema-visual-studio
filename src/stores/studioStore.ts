import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getDefaultPreset, getPresetById, listPresets } from '@/presets/registry'

export const useStudioStore = defineStore('studio', () => {
  const presets = listPresets()
  const activePresetId = ref<string>(getDefaultPreset().id)
  const activePageId = ref<string>(getDefaultPreset().pages[0]?.id ?? 'home')
  const selectedFieldKey = ref<string | null>(getDefaultPreset().fields[0]?.key ?? null)

  const activePreset = computed(() => {
    return getPresetById(activePresetId.value) ?? getDefaultPreset()
  })

  const activePage = computed(() => {
    return (
      activePreset.value.pages.find((page) => page.id === activePageId.value) ??
      activePreset.value.pages[0]
    )
  })

  function selectPreset(presetId: string): void {
    const nextPreset = getPresetById(presetId)
    if (!nextPreset) return
    activePresetId.value = nextPreset.id
    activePageId.value = nextPreset.pages[0]?.id ?? ''
    selectedFieldKey.value = nextPreset.fields[0]?.key ?? null
  }

  function selectPage(pageId: string): void {
    const exists = activePreset.value.pages.some((page) => page.id === pageId)
    if (exists) {
      activePageId.value = pageId
    }
  }

  function selectField(fieldKey: string | null): void {
    selectedFieldKey.value = fieldKey
    if (!fieldKey) return

    const field = activePreset.value.fields.find((item) => item.key === fieldKey)
    if (!field || field.bindings.length === 0) return

    const isBoundToActivePage = field.bindings.some(
      (binding) => binding.pageId === activePageId.value,
    )
    if (!isBoundToActivePage && field.bindings[0]) {
      activePageId.value = field.bindings[0].pageId
    }
  }

  return {
    presets,
    activePresetId,
    activePageId,
    selectedFieldKey,
    activePreset,
    activePage,
    selectPreset,
    selectPage,
    selectField,
  }
})
