<script setup lang="ts">
import { type ComponentPublicInstance, nextTick, ref, watch } from 'vue'
import { getReferencesForField } from '@/core/referenceGraph'
import type { FieldDefinition, FieldValidationIssue } from '@/core/types'
import { useStudioStore } from '@/stores/studioStore'

const store = useStudioStore()

const inputRefs = new Map<string, HTMLInputElement | HTMLTextAreaElement>()
const fieldCardRefs = new Map<string, HTMLElement>()
const activeInputKey = ref<string | null>(null)

function setInputRef(
  fieldKey: string,
  el: Element | ComponentPublicInstance | null,
): void {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    inputRefs.set(fieldKey, el)
  } else {
    inputRefs.delete(fieldKey)
  }
}

function setCardRef(
  fieldKey: string,
  el: Element | ComponentPublicInstance | null,
): void {
  if (el instanceof HTMLElement) {
    fieldCardRefs.set(fieldKey, el)
  } else {
    fieldCardRefs.delete(fieldKey)
  }
}

watch(
  () => store.focusFieldRequest,
  async (request) => {
    if (!request) return
    await nextTick()
    const cardEl = fieldCardRefs.get(request.fieldKey)
    cardEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    const inputEl = inputRefs.get(request.fieldKey)
    inputEl?.focus()
  },
)

function getFieldRefCount(fieldKey: string): number {
  return getReferencesForField(store.referenceGraph, fieldKey).length
}

function getFieldIssue(fieldKey: string): FieldValidationIssue | undefined {
  return store.activeRowIssues.find((issue) => issue.fieldKey === fieldKey)
}

function rowHasErrors(rowIndex: number): boolean {
  return store.validationResult.issues.some((issue) => issue.rowIndex === rowIndex)
}

function isLongTextField(field: FieldDefinition): boolean {
  return field.key === 'description' || field.key === 'narrative'
}

function handleInput(field: FieldDefinition, event: Event): void {
  const target = event.target as HTMLInputElement | HTMLTextAreaElement
  store.updateFieldValue(store.activeRowIndex, field.csvHeader, target.value)
}
</script>

<template>
  <div
    class="rounded-xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
  >
    <div
      class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3"
    >
      <div>
        <h3 class="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          Schema Fields &amp; Live Editor ({{ store.activePreset.fields.length }})
        </h3>
        <p class="mt-0.5 text-xs text-zinc-500">
          修改欄位文字會即時同步至右側手機預覽並重新執行 Zod 驗證
        </p>
      </div>

      <!-- Data Row Switcher -->
      <div
        v-if="store.editableRows.length > 0"
        class="flex flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-stone-100/80 p-0.5"
      >
        <button
          v-for="(row, idx) in store.editableRows"
          :key="row.lineNumber"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition"
          :class="
            store.activeRowIndex === idx
              ? 'bg-white text-zinc-900 shadow-2xs'
              : 'text-zinc-500 hover:text-zinc-800'
          "
          @click="store.selectRow(idx)"
        >
          <span
            v-if="rowHasErrors(idx)"
            class="h-1.5 w-1.5 rounded-full bg-rose-500"
          />
          第 {{ idx + 1 }} 筆
        </button>
      </div>
    </div>

    <div
      v-if="!store.activeRow"
      class="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-6 text-center text-xs text-zinc-500"
    >
      目前沒有可編輯的資料列，請點擊上方「載入合法範例」或匯入有效的 CSV。
    </div>

    <div
      v-else
      class="space-y-3"
    >
      <div
        v-for="field in store.activePreset.fields"
        :key="field.key"
        :ref="(el) => setCardRef(field.key, el)"
        class="rounded-xl border p-4 transition-all"
        :class="
          store.selectedFieldKey === field.key
            ? 'border-amber-500 bg-amber-50/45 shadow-xs ring-1 ring-amber-500/25'
            : 'border-stone-200 bg-white hover:border-stone-300'
        "
        @click="store.selectField(field.key)"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <label
              :for="`field-input-${field.key}`"
              class="cursor-pointer text-sm font-semibold text-zinc-900"
            >
              {{ field.label }}
            </label>
            <span
              v-if="field.required"
              class="text-xs font-bold text-amber-600"
              title="必填欄位"
            >
              *
            </span>
            <code
              class="rounded border px-1.5 py-0.5 font-mono text-[11px]"
              :class="
                store.selectedFieldKey === field.key
                  ? 'border-amber-300/80 bg-amber-100/70 text-amber-900'
                  : 'border-stone-200 bg-stone-100 text-zinc-700'
              "
            >
              {{ field.key }}
            </code>
          </div>

          <span
            class="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
            :class="
              getFieldRefCount(field.key) > 1
                ? 'border-amber-300/80 bg-amber-100/80 text-amber-800'
                : 'border-stone-200 bg-stone-100 text-zinc-600'
            "
          >
            {{
              getFieldRefCount(field.key) > 1
                ? `跨頁共用 · ${getFieldRefCount(field.key)} 處`
                : `引用 ${getFieldRefCount(field.key)} 處`
            }}
          </span>
        </div>

        <p class="mt-1 text-xs leading-relaxed text-zinc-500">
          {{ field.description }}
        </p>

        <div class="mt-2.5">
          <textarea
            v-if="isLongTextField(field)"
            :id="`field-input-${field.key}`"
            :ref="(el) => setInputRef(field.key, el)"
            :value="store.activeRow.values[field.csvHeader] ?? ''"
            rows="2"
            class="w-full rounded-lg border px-3 py-2 text-xs leading-relaxed transition focus:outline-none"
            :class="
              getFieldIssue(field.key)
                ? 'border-rose-400 bg-rose-50/40 text-rose-950 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                : activeInputKey === field.key
                  ? 'border-amber-500 bg-white text-zinc-900 ring-2 ring-amber-500/20'
                  : 'border-stone-300 bg-stone-50/60 text-zinc-900 focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20'
            "
            @focus="activeInputKey = field.key; store.selectField(field.key)"
            @blur="activeInputKey = null"
            @input="handleInput(field, $event)"
          />
          <input
            v-else
            :id="`field-input-${field.key}`"
            :ref="(el) => setInputRef(field.key, el)"
            type="text"
            :value="store.activeRow.values[field.csvHeader] ?? ''"
            class="w-full rounded-lg border px-3 py-1.5 text-xs transition focus:outline-none"
            :class="
              getFieldIssue(field.key)
                ? 'border-rose-400 bg-rose-50/40 text-rose-950 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                : activeInputKey === field.key
                  ? 'border-amber-500 bg-white text-zinc-900 ring-2 ring-amber-500/20'
                  : 'border-stone-300 bg-stone-50/60 text-zinc-900 focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20'
            "
            @focus="activeInputKey = field.key; store.selectField(field.key)"
            @blur="activeInputKey = null"
            @input="handleInput(field, $event)"
          >
        </div>

        <p
          v-if="getFieldIssue(field.key)"
          class="mt-1.5 text-[11px] font-medium text-rose-600"
        >
          {{ getFieldIssue(field.key)?.message }}
        </p>

        <div class="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
          <span class="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-zinc-600">
            CSV: {{ field.csvHeader }}
          </span>
          <span class="text-stone-300">·</span>
          <span>
            位置：{{ field.bindings.map((b) => `${b.pageLabel} / ${b.slotLabel}`).join('、') }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
