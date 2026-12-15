<script setup lang="ts">
import { ref } from 'vue'
import { useStudioStore } from '@/stores/studioStore'

const store = useStudioStore()
const copiedPrompt = ref(false)

async function copyAiPrompt(): Promise<void> {
  if (!store.aiFixPrompt) return
  try {
    await navigator.clipboard.writeText(store.aiFixPrompt)
    copiedPrompt.value = true
    setTimeout(() => {
      copiedPrompt.value = false
    }, 2000)
  } catch {
    copiedPrompt.value = false
  }
}
</script>

<template>
  <div
    class="rounded-xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2.5">
        <h3 class="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          Zod Validation
        </h3>
        <span
          v-if="store.validationResult.valid && store.editableRows.length > 0"
          class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {{ store.editableRows.length }} 筆全數通過 · 0 錯誤
        </span>
        <span
          v-else-if="store.validationResult.issues.length > 0"
          class="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-rose-500" />
          {{ store.validationResult.issues.length }} 項欄位錯誤
        </span>
      </div>

      <button
        v-if="store.aiFixPrompt"
        type="button"
        class="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 transition hover:border-amber-400 hover:bg-amber-100"
        @click="copyAiPrompt"
      >
        {{ copiedPrompt ? '已複製 AI 修正 Prompt ✓' : '複製 AI 修正 Prompt' }}
      </button>
    </div>

    <p
      v-if="store.validationResult.valid && store.editableRows.length > 0"
      class="mt-2 text-xs text-zinc-500"
    >
      所有資料列皆符合 {{ store.activePreset.name }} 的 Zod Schema 規範，可直接用於預覽與匯出。
    </p>

    <div
      v-else-if="store.validationResult.issues.length > 0"
      class="mt-3 max-h-52 space-y-1.5 overflow-y-auto pr-1"
    >
      <button
        v-for="(issue, idx) in store.validationResult.issues"
        :key="`${issue.rowIndex}-${issue.fieldKey}-${idx}`"
        type="button"
        class="flex w-full items-start justify-between gap-3 rounded-lg border border-rose-200/80 bg-rose-50/50 px-3 py-2 text-left text-xs transition hover:border-rose-300 hover:bg-rose-50"
        @click="store.jumpToIssue(issue)"
      >
        <div class="space-y-0.5">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-800">
              第 {{ issue.lineNumber ?? issue.rowIndex + 2 }} 列
            </span>
            <code class="font-mono text-[11px] font-semibold text-zinc-800">
              {{ issue.csvHeader }}
            </code>
          </div>
          <p class="text-rose-800">
            {{ issue.message }}
          </p>
        </div>

        <span class="shrink-0 text-[11px] font-medium text-rose-600">
          定位 →
        </span>
      </button>
    </div>
  </div>
</template>
