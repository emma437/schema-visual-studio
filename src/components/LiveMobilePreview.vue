<script setup lang="ts">
import { computed } from 'vue'
import { getReferencesForField, isSlotHighlighted } from '@/core/referenceGraph'
import type { PreviewBlock } from '@/core/types'
import { useStudioStore } from '@/stores/studioStore'

const store = useStudioStore()

const selectedField = computed(() =>
  store.activePreset.fields.find((field) => field.key === store.selectedFieldKey),
)

const selectedFieldRefs = computed(() => {
  if (!store.selectedFieldKey) return []
  return getReferencesForField(store.referenceGraph, store.selectedFieldKey)
})

function getBlockPrimaryFieldKey(block: PreviewBlock): string {
  switch (block.type) {
    case 'header':
    case 'banner':
    case 'bodyText':
      return block.fieldKey
    case 'card':
      return block.titleKey
    case 'actionButton':
      return block.labelKey
  }
}

function getFieldText(fieldKey: string): string {
  const val = store.previewValues[fieldKey]
  if (val && val.trim().length > 0) return val
  return `[${fieldKey}]`
}

function isHighlighted(slotId: string): boolean {
  return isSlotHighlighted(store.referenceGraph, slotId, store.selectedFieldKey)
}
</script>

<template>
  <div
    class="rounded-xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] lg:sticky lg:top-20"
  >
    <div
      class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3"
    >
      <div class="flex items-center gap-2">
        <h3 class="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          Live Mobile Preview
        </h3>
        <span
          v-if="store.editableRows.length > 0"
          class="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600"
        >
          Row {{ store.activeRowIndex + 1 }}/{{ store.editableRows.length }}
        </span>
      </div>

      <div class="flex rounded-lg border border-stone-200 bg-stone-100/90 p-0.5">
        <button
          v-for="page in store.activePreset.pages"
          :key="page.id"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-medium transition-all"
          :class="
            store.activePageId === page.id
              ? 'bg-white text-zinc-900 shadow-2xs'
              : 'text-zinc-500 hover:text-zinc-800'
          "
          @click="store.selectPage(page.id)"
        >
          {{ page.title }}
        </button>
      </div>
    </div>

    <!-- Realistic Mobile Device Frame -->
    <div
      class="mx-auto w-full max-w-[330px] rounded-[2.5rem] border-[6px] border-zinc-800 bg-zinc-900 p-1.5 shadow-[0_20px_50px_-12px_rgba(24,24,27,0.18)]"
    >
      <div
        class="flex min-h-[500px] flex-col overflow-hidden rounded-[2rem] border border-zinc-700/20 bg-[#FDFCFB]"
      >
        <!-- Device Status Bar & Dynamic Island -->
        <div class="flex items-center justify-between px-5 pt-3 pb-2">
          <span class="font-mono text-[11px] font-semibold text-zinc-800">9:41</span>
          <div class="h-4 w-20 rounded-full bg-zinc-900" />
          <div class="flex items-center gap-1">
            <span class="h-2 w-2 rounded-full bg-zinc-800" />
            <span class="h-2.5 w-4 rounded-xs border border-zinc-800 bg-zinc-800" />
          </div>
        </div>

        <!-- Active Mobile Page Screen -->
        <div
          v-if="store.activePage"
          class="flex-1 space-y-3 px-4 pt-2 pb-4"
        >
          <div
            class="flex items-center justify-between text-[10px] font-medium text-zinc-400"
          >
            <span>{{ store.activePage.title }}</span>
            <span class="font-mono">{{ store.activePage.blocks.length }} blocks</span>
          </div>

          <button
            v-for="block in store.activePage.blocks"
            :key="block.slotId"
            type="button"
            :data-highlighted="isHighlighted(block.slotId)"
            class="w-full text-left transition-all"
            :class="[
              block.type === 'actionButton'
                ? 'rounded-xl px-4 py-3 text-center'
                : 'rounded-xl border p-3.5',
              isHighlighted(block.slotId)
                ? block.type === 'actionButton'
                  ? 'bg-amber-600 text-white shadow-sm ring-2 ring-amber-400 ring-offset-2 ring-offset-[#FDFCFB]'
                  : 'border-amber-500 bg-amber-50/75 shadow-xs ring-2 ring-amber-500/30'
                : block.type === 'actionButton'
                  ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                  : block.type === 'banner'
                    ? 'border-stone-200 bg-stone-100/90 hover:border-stone-300'
                    : 'border-stone-200 bg-white hover:border-stone-300',
            ]"
            @click="store.selectField(getBlockPrimaryFieldKey(block), { focusInput: true })"
          >
            <!-- Block Slot Meta -->
            <div class="mb-1.5 flex items-center justify-between gap-2 text-[10px]">
              <span
                class="font-mono"
                :class="
                  block.type === 'actionButton'
                    ? 'text-zinc-300'
                    : isHighlighted(block.slotId)
                      ? 'font-semibold text-amber-800'
                      : 'text-zinc-400'
                "
              >
                {{ block.slotId }}
              </span>
              <span
                v-if="isHighlighted(block.slotId)"
                class="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                :class="
                  block.type === 'actionButton'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-600 text-white'
                "
              >
                Highlighted
              </span>
            </div>

            <!-- Header Block -->
            <template v-if="block.type === 'header'">
              <p class="text-base font-bold tracking-tight text-zinc-900">
                {{ getFieldText(block.fieldKey) }}
              </p>
            </template>

            <!-- Banner Block -->
            <template v-else-if="block.type === 'banner'">
              <div class="space-y-1.5">
                <span
                  v-if="block.badgeKey"
                  class="inline-block rounded-full border border-stone-300 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-700"
                >
                  {{ getFieldText(block.badgeKey) }}
                </span>
                <p class="text-xs leading-relaxed font-medium text-zinc-700">
                  {{ getFieldText(block.fieldKey) }}
                </p>
              </div>
            </template>

            <!-- Card Block -->
            <template v-else-if="block.type === 'card'">
              <div class="space-y-1">
                <p class="text-sm font-semibold text-zinc-900">
                  {{ getFieldText(block.titleKey) }}
                </p>
                <p
                  v-if="block.subtitleKey"
                  class="text-xs leading-relaxed text-zinc-600"
                >
                  {{ getFieldText(block.subtitleKey) }}
                </p>
              </div>
            </template>

            <!-- Body Text Block -->
            <template v-else-if="block.type === 'bodyText'">
              <p class="text-xs leading-relaxed text-zinc-700">
                {{ getFieldText(block.fieldKey) }}
              </p>
            </template>

            <!-- Action Button Block -->
            <template v-else-if="block.type === 'actionButton'">
              <span class="text-xs font-semibold tracking-wide text-white">
                {{ getFieldText(block.labelKey) }}
              </span>
            </template>
          </button>
        </div>

        <!-- Device Home Indicator -->
        <div class="py-2.5">
          <div class="mx-auto h-1 w-28 rounded-full bg-zinc-300" />
        </div>
      </div>
    </div>

    <!-- Cross-Page Reference Navigator -->
    <div
      v-if="selectedField"
      class="mt-4 rounded-xl border border-stone-200 bg-stone-50/90 p-3.5 text-xs"
    >
      <div class="flex items-center justify-between gap-2">
        <p class="font-semibold text-zinc-800">
          目前聚焦：<span class="text-amber-700">{{ selectedField.label }}</span>
          <code class="ml-1.5 rounded bg-stone-200/70 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700">
            {{ selectedField.key }}
          </code>
        </p>
        <span class="text-[11px] text-zinc-500">
          {{ selectedFieldRefs.length }} 個引用位置
        </span>
      </div>
      <div class="mt-2.5 flex flex-wrap gap-1.5">
        <button
          v-for="refItem in selectedFieldRefs"
          :key="refItem.slotId"
          type="button"
          class="rounded-lg border px-2.5 py-1 text-[11px] font-medium transition"
          :class="
            store.activePageId === refItem.pageId
              ? 'border-amber-400 bg-amber-100/80 text-amber-900'
              : 'border-stone-300 bg-white text-zinc-700 hover:border-amber-400 hover:text-amber-800'
          "
          @click="store.selectPage(refItem.pageId)"
        >
          <span v-if="store.activePageId !== refItem.pageId">前往 </span>
          {{ refItem.pageTitle }} · {{ refItem.slotId }}
        </button>
      </div>
    </div>
  </div>
</template>
