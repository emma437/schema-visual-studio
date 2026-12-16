<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { DiffKind } from '@/core/diffEngine'
import { useStudioStore } from '@/stores/studioStore'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useStudioStore()

const activeTab = ref<'diff' | 'json'>('diff')
const copiedJson = ref(false)
const baseConfigError = ref<string | null>(null)

const formattedJson = computed(() => JSON.stringify(store.exportedJson, null, 2))

function handleKeydown(event: KeyboardEvent): void {
  if (props.open && event.key === 'Escape') {
    emit('close')
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})

function formatValue(value: unknown): string {
  if (value === undefined) return 'undefined'
  if (typeof value === 'string') return `"${value}"`
  return JSON.stringify(value)
}

function getKindBadgeClass(kind: DiffKind): string {
  switch (kind) {
    case 'added':
      return 'border-emerald-200 bg-emerald-100 text-emerald-800'
    case 'removed':
      return 'border-rose-200 bg-rose-100 text-rose-800'
    case 'changed':
      return 'border-amber-200 bg-amber-100 text-amber-800'
  }
}

function getKindLabel(kind: DiffKind): string {
  switch (kind) {
    case 'added':
      return '新增'
    case 'removed':
      return '刪除'
    case 'changed':
      return '修改'
  }
}

async function copyJson(): Promise<void> {
  try {
    await navigator.clipboard.writeText(formattedJson.value)
    copiedJson.value = true
    setTimeout(() => {
      copiedJson.value = false
    }, 2000)
  } catch {
    copiedJson.value = false
  }
}

function downloadConfigJson(): void {
  const blob = new Blob([formattedJson.value], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'config.json'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

async function handleBaseConfigUpload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const text = await file.text()
  const result = store.importBaseConfig(text, file.name)
  baseConfigError.value = result.ok ? null : result.error
  input.value = ''
}

function handleClearBaseConfig(): void {
  baseConfigError.value = null
  store.clearBaseConfig()
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="json-diff-modal-title"
      @click.self="emit('close')"
    >
      <div
        class="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl"
      >
        <!-- Modal Header -->
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-6 py-4">
          <div>
            <h2
              id="json-diff-modal-title"
              class="text-sm font-semibold text-zinc-900"
            >
              JSON 差異檢視與匯出
            </h2>
            <p class="mt-0.5 text-xs text-zinc-500">
              比對自匯入／上次基準以來的設定變更，並匯出標準 `config.json`
            </p>
          </div>

          <div class="flex items-center gap-2">
            <label
              class="cursor-pointer rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:border-amber-400 hover:text-amber-800"
            >
              匯入基底 config.json
              <input
                type="file"
                accept=".json,application/json"
                class="hidden"
                @change="handleBaseConfigUpload"
              >
            </label>
            <button
              type="button"
              class="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-zinc-600 transition hover:bg-stone-100 hover:text-zinc-900"
              @click="emit('close')"
            >
              關閉 Esc
            </button>
          </div>
        </div>

        <!-- Tabs & Diff Summary -->
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 bg-stone-50/70 px-6 py-3">
          <div class="flex rounded-lg border border-stone-200 bg-stone-100 p-0.5">
            <button
              type="button"
              class="rounded-md px-3 py-1 text-xs font-medium transition"
              :class="
                activeTab === 'diff'
                  ? 'bg-white text-zinc-900 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              "
              @click="activeTab = 'diff'"
            >
              變更差異 ({{ store.jsonDiff.entries.length }})
            </button>
            <button
              type="button"
              class="rounded-md px-3 py-1 text-xs font-medium transition"
              :class="
                activeTab === 'json'
                  ? 'bg-white text-zinc-900 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              "
              @click="activeTab = 'json'"
            >
              完整 JSON 預覽
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
            <span class="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700">
              +{{ store.jsonDiff.addedCount }} 新增
            </span>
            <span class="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-800">
              ~{{ store.jsonDiff.changedCount }} 修改
            </span>
            <span class="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-rose-700">
              -{{ store.jsonDiff.removedCount }} 刪除
            </span>
          </div>
        </div>

        <!-- Base Config Status / Error -->
        <div
          v-if="store.baseConfigName"
          class="flex items-center justify-between gap-2 border-b border-emerald-200 bg-emerald-50/70 px-6 py-2 text-xs text-emerald-800"
        >
          <span>
            已套用基底模板：<strong class="font-mono">{{ store.baseConfigName }}</strong>（保留非列表欄位，僅更新資料陣列）
          </span>
          <button
            type="button"
            class="rounded border border-emerald-300 bg-white px-2 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
            @click="handleClearBaseConfig"
          >
            清除基底
          </button>
        </div>

        <div
          v-if="baseConfigError"
          class="border-b border-rose-200 bg-rose-50 px-6 py-2 text-xs text-rose-800"
        >
          {{ baseConfigError }}
        </div>

        <!-- Validation Warning Banner -->
        <div
          v-if="!store.validationResult.valid"
          class="border-b border-amber-200 bg-amber-50/80 px-6 py-2.5 text-xs text-amber-900"
        >
          注意：目前尚有 {{ store.validationResult.issues.length }} 項欄位驗證錯誤，匯出結果僅包含已通過驗證的資料列。
        </div>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto p-6">
          <!-- Diff View -->
          <div v-if="activeTab === 'diff'">
            <div
              v-if="!store.jsonDiff.hasChanges"
              class="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-8 text-center text-xs text-zinc-500"
            >
              目前輸出 JSON 與匯入基準完全一致，尚無新增、修改或刪除項目。
            </div>

            <div
              v-else
              class="space-y-2.5"
            >
              <div
                v-for="(entry, idx) in store.jsonDiff.entries"
                :key="`${entry.path}-${idx}`"
                class="rounded-xl border border-stone-200 bg-white p-3.5 text-xs"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <code class="font-mono font-semibold text-zinc-900">
                    {{ entry.path }}
                  </code>
                  <span
                    class="rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                    :class="getKindBadgeClass(entry.kind)"
                  >
                    {{ getKindLabel(entry.kind) }}
                  </span>
                </div>

                <div class="mt-2 space-y-1 font-mono text-[11px]">
                  <div
                    v-if="entry.kind === 'removed' || entry.kind === 'changed'"
                    class="rounded-md bg-rose-50 px-2.5 py-1.5 text-rose-800"
                  >
                    <span class="mr-1.5 font-bold">-</span>
                    <span class="break-all">{{ formatValue(entry.before) }}</span>
                  </div>
                  <div
                    v-if="entry.kind === 'added' || entry.kind === 'changed'"
                    class="rounded-md bg-emerald-50 px-2.5 py-1.5 text-emerald-800"
                  >
                    <span class="mr-1.5 font-bold">+</span>
                    <span class="break-all">{{ formatValue(entry.after) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Full JSON View -->
          <div v-else>
            <pre
              class="overflow-x-auto rounded-xl border border-stone-200 bg-stone-50 p-4 font-mono text-xs leading-relaxed text-zinc-800"
            >{{ formattedJson }}</pre>
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 bg-stone-50/60 px-6 py-3.5">
          <button
            v-if="store.jsonDiff.hasChanges"
            type="button"
            class="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-stone-400 hover:bg-stone-100"
            @click="store.captureBaseline"
          >
            設為新比對基準
          </button>
          <span
            v-else
            class="text-xs text-zinc-400"
          >
            已同步目前基準快照
          </span>

          <div class="flex items-center gap-2">
            <button
              type="button"
              class="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition hover:border-stone-400 hover:bg-stone-100"
              @click="copyJson"
            >
              {{ copiedJson ? '已複製 JSON ✓' : '複製 JSON' }}
            </button>
            <button
              type="button"
              class="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800"
              @click="downloadConfigJson"
            >
              下載 config.json
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
