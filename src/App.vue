<script setup lang="ts">
import { computed, ref } from 'vue'
import CsvImporter from '@/components/CsvImporter.vue'
import FieldEditor from '@/components/FieldEditor.vue'
import JsonDiffModal from '@/components/JsonDiffModal.vue'
import LiveMobilePreview from '@/components/LiveMobilePreview.vue'
import ValidationPanel from '@/components/ValidationPanel.vue'
import { useStudioStore } from '@/stores/studioStore'

const store = useStudioStore()

const isJsonModalOpen = ref(false)
const sharedFieldCount = computed(() => store.referenceGraph.sharedFieldKeys.length)

function handleDownloadCsv(): void {
  if (store.editableRows.length === 0) return
  const blob = new Blob([store.exportedCsv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${store.activePresetId}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="min-h-screen bg-[#F7F6F2] text-zinc-900">
    <!-- Top Studio Bar -->
    <header class="sticky top-0 z-20 border-b border-stone-200/90 bg-white/90 backdrop-blur-md">
      <div class="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-3">
        <div class="flex items-center gap-3">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-xs font-bold tracking-wider text-amber-400 shadow-xs"
          >
            SV
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-sm font-semibold tracking-tight text-zinc-900">
                Schema Visual Studio
              </h1>
              <span
                class="rounded-full border border-stone-200 bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-600"
              >
                v0.1 Workbench
              </span>
            </div>
            <p class="text-xs text-zinc-500">
              Config-Driven Schema Studio · Vue 3 + Strict TypeScript + Zod
            </p>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <label
            for="preset-select"
            class="text-xs font-medium text-zinc-500"
          >
            Active Preset
          </label>
          <select
            id="preset-select"
            :value="store.activePresetId"
            class="rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-sm font-medium text-zinc-800 shadow-2xs transition hover:border-stone-400 focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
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

          <button
            type="button"
            :disabled="store.editableRows.length === 0"
            class="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-2xs transition hover:border-stone-400 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
            @click="handleDownloadCsv"
          >
            下載 CSV
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-zinc-800"
            @click="isJsonModalOpen = true"
          >
            <span>JSON Diff / 匯出</span>
            <span
              v-if="store.jsonDiff.hasChanges"
              class="rounded-full bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-950"
            >
              {{ store.jsonDiff.entries.length }}
            </span>
          </button>
        </div>
      </div>
    </header>

    <!-- Main Two-Pane Workbench -->
    <main class="mx-auto grid max-w-[1360px] gap-6 px-6 py-6 lg:grid-cols-12">
      <!-- Left Column: Preset Summary, CSV Importer, Validation & Field Editor -->
      <section class="space-y-4 lg:col-span-7">
        <!-- Preset Context Card -->
        <div
          class="rounded-xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="max-w-xl">
              <div class="flex items-center gap-2">
                <h2 class="text-base font-semibold tracking-tight text-zinc-900">
                  {{ store.activePreset.name }}
                </h2>
                <span
                  v-if="store.validationResult.valid && store.csvParseErrors.length === 0"
                  class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700"
                >
                  <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Schema Ready
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800"
                >
                  <span class="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  需修正資料
                </span>
              </div>
              <p class="mt-1.5 text-xs leading-relaxed text-zinc-600">
                {{ store.activePreset.description }}
              </p>
            </div>

            <div class="flex items-center gap-2 text-xs">
              <div class="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-center">
                <div class="font-mono text-sm font-semibold text-zinc-900">
                  {{ store.activePreset.fields.length }}
                </div>
                <div class="text-[10px] text-zinc-500">
                  欄位數
                </div>
              </div>
              <div class="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-center">
                <div class="font-mono text-sm font-semibold text-zinc-900">
                  {{ store.activePreset.pages.length }}
                </div>
                <div class="text-[10px] text-zinc-500">
                  預覽頁面
                </div>
              </div>
              <div
                class="rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-1.5 text-center"
              >
                <div class="font-mono text-sm font-semibold text-amber-700">
                  {{ sharedFieldCount }}
                </div>
                <div class="text-[10px] text-amber-700/80">
                  跨頁共用
                </div>
              </div>
            </div>
          </div>
        </div>

        <CsvImporter />
        <ValidationPanel />
        <FieldEditor />
      </section>

      <!-- Right Column: Live Mobile Preview Shell -->
      <section class="lg:col-span-5">
        <LiveMobilePreview />
      </section>
    </main>

    <JsonDiffModal
      :open="isJsonModalOpen"
      @close="isJsonModalOpen = false"
    />
  </div>
</template>
