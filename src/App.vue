<script setup lang="ts">
import { computed } from 'vue'
import type { PreviewBlock } from '@/core/types'
import { useStudioStore } from '@/stores/studioStore'

const store = useStudioStore()

const selectedField = computed(() =>
  store.activePreset.fields.find((field) => field.key === store.selectedFieldKey),
)

function getBlockFieldKeys(block: PreviewBlock): string[] {
  switch (block.type) {
    case 'header':
    case 'bodyText':
      return [block.fieldKey]
    case 'banner':
      return block.badgeKey ? [block.fieldKey, block.badgeKey] : [block.fieldKey]
    case 'card':
      return block.subtitleKey ? [block.titleKey, block.subtitleKey] : [block.titleKey]
    case 'actionButton':
      return [block.labelKey]
  }
}

function isBlockHighlighted(block: PreviewBlock): boolean {
  if (!store.selectedFieldKey) return false
  return getBlockFieldKeys(block).includes(store.selectedFieldKey)
}

function getBlockSummary(block: PreviewBlock): string {
  switch (block.type) {
    case 'header':
      return `Header · ${block.fieldKey}`
    case 'banner':
      return block.badgeKey
        ? `Banner · ${block.fieldKey} (${block.badgeKey})`
        : `Banner · ${block.fieldKey}`
    case 'card':
      return block.subtitleKey
        ? `Card · ${block.titleKey} / ${block.subtitleKey}`
        : `Card · ${block.titleKey}`
    case 'bodyText':
      return `Body Text · ${block.fieldKey}`
    case 'actionButton':
      return `Action Button · ${block.labelKey}`
  }
}
</script>

<template>
  <div class="min-h-screen bg-slate-950 text-slate-100">
    <!-- Top Studio Bar -->
    <header class="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div class="flex items-center gap-3">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/20 text-sm font-bold text-indigo-300 ring-1 ring-indigo-400/40"
          >
            SV
          </div>
          <div>
            <h1 class="text-base font-semibold tracking-tight text-white">
              Schema Visual Studio
            </h1>
            <p class="text-xs text-slate-400">
              Visual Config-Driven Schema Studio · Vue 3 + TypeScript Strict + Zod
            </p>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <label
            for="preset-select"
            class="text-xs font-medium text-slate-400"
          >
            Active Preset
          </label>
          <select
            id="preset-select"
            :value="store.activePresetId"
            class="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 focus:border-indigo-400 focus:outline-none"
            @change="store.selectPreset(($event.target as HTMLSelectElement).value)"
          >
            <option
              v-for="preset in store.presets"
              :key="preset.id"
              :value="preset.id"
            >
              {{ preset.name }}
            </option>
          </select>
        </div>
      </div>
    </header>

    <!-- Main Studio Blueprint Workspace -->
    <main class="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-12">
      <!-- Left Column: Schema Field Explorer -->
      <section class="space-y-4 lg:col-span-7">
        <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-semibold text-white">
                {{ store.activePreset.name }}
              </h2>
              <p class="mt-1 text-xs text-slate-400">
                {{ store.activePreset.description }}
              </p>
            </div>
            <span
              class="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30"
            >
              Week 1 Skeleton Ready
            </span>
          </div>
        </div>

        <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div class="mb-4 flex items-center justify-between">
            <h3 class="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Schema Fields &amp; Cross-Page Bindings ({{ store.activePreset.fields.length }})
            </h3>
            <span class="text-xs text-slate-500">
              點選欄位以檢視右側對應預覽區塊
            </span>
          </div>

          <div class="space-y-2.5">
            <button
              v-for="field in store.activePreset.fields"
              :key="field.key"
              type="button"
              class="w-full rounded-lg border p-3.5 text-left transition"
              :class="
                store.selectedFieldKey === field.key
                  ? 'border-indigo-400 bg-indigo-500/10 ring-1 ring-indigo-400/50'
                  : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
              "
              @click="store.selectField(field.key)"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-medium text-white">{{ field.label }}</span>
                  <code
                    class="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] text-indigo-300"
                  >
                    {{ field.key }}
                  </code>
                </div>

                <span
                  class="rounded-full px-2 py-0.5 text-[11px] font-medium"
                  :class="
                    field.bindings.length > 1
                      ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30'
                      : 'bg-slate-800 text-slate-300'
                  "
                >
                  共用引用：{{ field.bindings.length }} 處
                </span>
              </div>

              <p class="mt-1.5 text-xs text-slate-400">
                {{ field.description }}
              </p>

              <div class="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span>CSV 標頭：{{ field.csvHeader }}</span>
                <span>·</span>
                <span>
                  位置：{{ field.bindings.map((b) => `${b.pageLabel} / ${b.slotLabel}`).join('、') }}
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>

      <!-- Right Column: Live Mobile Preview Shell -->
      <section class="lg:col-span-5">
        <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div class="mb-4 flex items-center justify-between gap-2">
            <h3 class="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Mobile Preview Shell
            </h3>

            <div class="flex rounded-lg bg-slate-950 p-1 ring-1 ring-slate-800">
              <button
                v-for="page in store.activePreset.pages"
                :key="page.id"
                type="button"
                class="rounded-md px-2.5 py-1 text-xs font-medium transition"
                :class="
                  store.activePageId === page.id
                    ? 'bg-indigo-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                "
                @click="store.selectPage(page.id)"
              >
                {{ page.title }}
              </button>
            </div>
          </div>

          <!-- Phone Frame -->
          <div
            class="mx-auto max-w-[320px] rounded-[2rem] border-4 border-slate-800 bg-slate-950 p-4 shadow-2xl"
          >
            <div class="mx-auto mb-4 h-1.5 w-16 rounded-full bg-slate-800" />

            <div
              v-if="store.activePage"
              class="space-y-3"
            >
              <div
                v-for="block in store.activePage.blocks"
                :key="block.slotId"
                :data-highlighted="isBlockHighlighted(block)"
                class="rounded-xl border p-3 transition"
                :class="
                  isBlockHighlighted(block)
                    ? 'border-indigo-400 bg-indigo-500/15 ring-2 ring-indigo-400/40'
                    : 'border-slate-800 bg-slate-900/80'
                "
              >
                <div class="flex items-center justify-between text-[11px]">
                  <span class="font-mono text-slate-400">{{ block.slotId }}</span>
                  <span
                    v-if="isBlockHighlighted(block)"
                    class="rounded bg-indigo-500/30 px-1.5 py-0.5 font-medium text-indigo-200"
                  >
                    Highlighted
                  </span>
                </div>
                <p class="mt-1.5 text-sm font-medium text-slate-100">
                  {{ getBlockSummary(block) }}
                </p>
              </div>
            </div>
          </div>

          <div
            v-if="selectedField"
            class="mt-4 rounded-lg border border-slate-800 bg-slate-950/80 p-3 text-xs text-slate-300"
          >
            <p class="font-medium text-indigo-300">
              目前聚焦欄位：{{ selectedField.label }} ({{ selectedField.key }})
            </p>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <button
                v-for="binding in selectedField.bindings"
                :key="binding.slotId"
                type="button"
                class="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:border-indigo-400"
                @click="store.selectPage(binding.pageId)"
              >
                前往：{{ binding.pageLabel }} · {{ binding.slotLabel }}
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>
