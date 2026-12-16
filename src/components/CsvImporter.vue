<script setup lang="ts">
import { ref, watch } from 'vue'
import { useStudioStore } from '@/stores/studioStore'

const store = useStudioStore()

const isExpanded = ref(false)
const isDragging = ref(false)
const draftCsv = ref(store.rawCsvText)

watch(
  () => store.rawCsvText,
  (nextText) => {
    draftCsv.value = nextText
  },
)

function applyDraftCsv(): void {
  store.importCsv(draftCsv.value)
}

function handleLoadValidSample(): void {
  store.loadSampleValidCsv()
}

function handleLoadInvalidSample(): void {
  store.loadSampleInvalidCsv()
}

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

async function readCsvFile(file: File): Promise<void> {
  const text = await file.text()
  draftCsv.value = text
  store.importCsv(text)
}

function handleFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    void readCsvFile(file)
    input.value = ''
  }
}

function handleDrop(event: DragEvent): void {
  isDragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) {
    void readCsvFile(file)
  }
}
</script>

<template>
  <div
    class="rounded-xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          CSV Import &amp; Sample Data
        </h3>
        <p class="mt-0.5 text-xs text-zinc-500">
          支援貼上 Google Sheet CSV、拖放 `.csv` 檔案，或一鍵載入範例測試驗證流程
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-stone-400 hover:bg-stone-100"
          @click="handleLoadValidSample"
        >
          載入合法範例
        </button>
        <button
          type="button"
          class="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 transition hover:border-amber-400 hover:bg-amber-100"
          @click="handleLoadInvalidSample"
        >
          載入含錯範例
        </button>
        <button
          type="button"
          :disabled="store.editableRows.length === 0"
          class="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-stone-400 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
          @click="handleDownloadCsv"
        >
          下載 CSV
        </button>
        <button
          type="button"
          class="rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
          :class="
            isExpanded
              ? 'border-zinc-900 bg-zinc-900 text-white'
              : 'border-stone-300 bg-white text-zinc-700 hover:border-stone-400'
          "
          @click="isExpanded = !isExpanded"
        >
          {{ isExpanded ? '收合輸入區' : '貼上 / 上傳 CSV' }}
        </button>
      </div>
    </div>

    <!-- CSV Structural Parse Errors -->
    <div
      v-if="store.csvParseErrors.length > 0"
      class="mt-3 rounded-lg border border-rose-200 bg-rose-50/80 p-3 text-xs text-rose-800"
    >
      <p class="font-semibold">
        CSV 格式解析錯誤（{{ store.csvParseErrors.length }} 項）
      </p>
      <ul class="mt-1.5 space-y-1">
        <li
          v-for="(err, idx) in store.csvParseErrors"
          :key="`${err.code}-${idx}`"
          class="flex items-start gap-2"
        >
          <span class="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold">
            {{ err.code }}
          </span>
          <span>{{ err.message }}</span>
        </li>
      </ul>
    </div>

    <!-- Missing Required Headers -->
    <div
      v-if="store.missingRequiredHeaders.length > 0"
      class="mt-3 rounded-lg border border-amber-300 bg-amber-50/80 p-3 text-xs text-amber-900"
    >
      <p class="font-semibold">
        CSV 缺少以下必填標頭欄位：
      </p>
      <div class="mt-1.5 flex flex-wrap gap-1.5">
        <code
          v-for="field in store.missingRequiredHeaders"
          :key="field.key"
          class="rounded border border-amber-300 bg-white px-2 py-0.5 font-mono text-[11px] text-amber-900"
        >
          {{ field.csvHeader }}
        </code>
      </div>
    </div>

    <!-- Collapsible CSV Input & Dropzone -->
    <div
      v-if="isExpanded"
      class="mt-4 space-y-3 border-t border-stone-100 pt-4"
    >
      <label
        class="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-4 text-center transition"
        :class="
          isDragging
            ? 'border-amber-500 bg-amber-50/70'
            : 'border-stone-300 bg-stone-50/60 hover:border-stone-400 hover:bg-stone-50'
        "
        @dragover.prevent="isDragging = true"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="handleDrop"
      >
        <input
          type="file"
          accept=".csv,text/csv"
          class="hidden"
          @change="handleFileChange"
        >
        <span class="text-xs font-medium text-zinc-700">
          拖放 `.csv` 檔案至此處，或<span class="text-amber-700 underline">點擊選擇檔案</span>
        </span>
        <span class="mt-0.5 text-[11px] text-zinc-500">
          自動處理 UTF-8 BOM、引號逗號與換行跳脫
        </span>
      </label>

      <div>
        <div class="mb-1.5 flex items-center justify-between">
          <label
            for="csv-raw-textarea"
            class="text-xs font-medium text-zinc-600"
          >
            原始 CSV 內容
          </label>
          <button
            type="button"
            class="rounded-lg bg-zinc-900 px-3 py-1 text-xs font-medium text-white transition hover:bg-zinc-800"
            @click="applyDraftCsv"
          >
            套用並驗證 CSV
          </button>
        </div>
        <textarea
          id="csv-raw-textarea"
          v-model="draftCsv"
          rows="5"
          spellcheck="false"
          class="w-full rounded-lg border border-stone-300 bg-stone-50 p-3 font-mono text-xs leading-relaxed text-zinc-800 transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
          placeholder="貼上包含標頭列的 CSV 內容..."
        />
      </div>
    </div>
  </div>
</template>
