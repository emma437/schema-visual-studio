<script setup lang="ts">
import { computed } from 'vue'
import type { PreviewBlock } from '@/core/types'
import { useStudioStore } from '@/stores/studioStore'

const store = useStudioStore()

const selectedField = computed(() =>
  store.activePreset.fields.find((field) => field.key === store.selectedFieldKey),
)

const sharedFieldCount = computed(
  () => store.activePreset.fields.filter((field) => field.bindings.length > 1).length,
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

function isBlockHighlighted(block: PreviewBlock): boolean {
  if (!store.selectedFieldKey) return false
  return getBlockFieldKeys(block).includes(store.selectedFieldKey)
}

function getBlockTypeLabel(block: PreviewBlock): string {
  switch (block.type) {
    case 'header':
      return 'Header'
    case 'banner':
      return 'Banner'
    case 'card':
      return 'Card'
    case 'bodyText':
      return 'Body Text'
    case 'actionButton':
      return 'Action Button'
  }
}

function getBlockSummary(block: PreviewBlock): string {
  switch (block.type) {
    case 'header':
      return block.fieldKey
    case 'banner':
      return block.badgeKey ? `${block.fieldKey} · ${block.badgeKey}` : block.fieldKey
    case 'card':
      return block.subtitleKey ? `${block.titleKey} / ${block.subtitleKey}` : block.titleKey
    case 'bodyText':
      return block.fieldKey
    case 'actionButton':
      return block.labelKey
  }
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
        </div>
      </div>
    </header>

    <!-- Main Two-Pane Workbench -->
    <main class="mx-auto grid max-w-[1360px] gap-6 px-6 py-6 lg:grid-cols-12">
      <!-- Left Column: Preset Summary & Schema Field Explorer -->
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
                  class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700"
                >
                  <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Schema Ready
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

        <!-- Schema Fields Explorer -->
        <div
          class="rounded-xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
        >
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <h3 class="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Schema Fields &amp; Cross-Page Bindings ({{ store.activePreset.fields.length }})
            </h3>
            <span class="text-xs text-zinc-500">
              點選欄位以檢視右側預覽高亮與跨頁引用
            </span>
          </div>

          <div class="space-y-2.5">
            <button
              v-for="field in store.activePreset.fields"
              :key="field.key"
              type="button"
              class="group w-full rounded-xl border p-4 text-left transition-all"
              :class="
                store.selectedFieldKey === field.key
                  ? 'border-amber-500 bg-amber-50/55 shadow-xs ring-1 ring-amber-500/30'
                  : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/70'
              "
              @click="store.selectField(field.key)"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="text-sm font-semibold transition-colors"
                    :class="
                      store.selectedFieldKey === field.key
                        ? 'text-zinc-950'
                        : 'text-zinc-800 group-hover:text-zinc-950'
                    "
                  >
                    {{ field.label }}
                  </span>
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
                    field.bindings.length > 1
                      ? 'border-amber-300/80 bg-amber-100/80 text-amber-800'
                      : 'border-stone-200 bg-stone-100 text-zinc-600'
                  "
                >
                  {{
                    field.bindings.length > 1
                      ? `跨頁共用 · ${field.bindings.length} 處`
                      : `單頁引用 · ${field.bindings.length} 處`
                  }}
                </span>
              </div>

              <p class="mt-1.5 text-xs leading-relaxed text-zinc-600">
                {{ field.description }}
              </p>

              <div class="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                <span class="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-zinc-600">
                  CSV: {{ field.csvHeader }}
                </span>
                <span class="text-stone-300">·</span>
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
        <div
          class="rounded-xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] lg:sticky lg:top-20"
        >
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <div class="flex items-center gap-2">
              <h3 class="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                Live Mobile Preview
              </h3>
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
                class="flex-1 space-y-2.5 px-4 pt-2 pb-4"
              >
                <div class="mb-1 flex items-center justify-between text-[10px] font-medium text-zinc-400">
                  <span>PAGE · {{ store.activePage.title }}</span>
                  <span class="font-mono">{{ store.activePage.blocks.length }} blocks</span>
                </div>

                <button
                  v-for="block in store.activePage.blocks"
                  :key="block.slotId"
                  type="button"
                  :data-highlighted="isBlockHighlighted(block)"
                  class="w-full text-left transition-all"
                  :class="[
                    block.type === 'actionButton'
                      ? 'rounded-xl px-4 py-3 text-center'
                      : 'rounded-xl border p-3',
                    isBlockHighlighted(block)
                      ? block.type === 'actionButton'
                        ? 'bg-amber-600 text-white shadow-sm ring-2 ring-amber-400 ring-offset-2 ring-offset-[#FDFCFB]'
                        : 'border-amber-500 bg-amber-50/80 shadow-xs ring-2 ring-amber-500/30'
                      : block.type === 'actionButton'
                        ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                        : block.type === 'banner'
                          ? 'border-stone-200 bg-stone-100/80 hover:border-stone-300'
                          : 'border-stone-200 bg-white hover:border-stone-300',
                  ]"
                  @click="store.selectField(getBlockPrimaryFieldKey(block))"
                >
                  <div class="flex items-center justify-between gap-2 text-[10px]">
                    <span
                      class="font-mono"
                      :class="
                        block.type === 'actionButton'
                          ? 'text-zinc-300'
                          : isBlockHighlighted(block)
                            ? 'font-semibold text-amber-800'
                            : 'text-zinc-400'
                      "
                    >
                      {{ block.slotId }}
                    </span>

                    <span
                      v-if="isBlockHighlighted(block)"
                      class="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                      :class="
                        block.type === 'actionButton'
                          ? 'bg-white/20 text-white'
                          : 'bg-amber-600 text-white'
                      "
                    >
                      Highlighted
                    </span>
                    <span
                      v-else
                      class="rounded px-1.5 py-0.5 text-[10px] font-medium"
                      :class="
                        block.type === 'actionButton'
                          ? 'bg-white/10 text-zinc-200'
                          : 'bg-stone-100 text-zinc-500'
                      "
                    >
                      {{ getBlockTypeLabel(block) }}
                    </span>
                  </div>

                  <p
                    class="mt-1.5 font-mono text-xs font-semibold"
                    :class="
                      block.type === 'actionButton'
                        ? 'text-white'
                        : isBlockHighlighted(block)
                          ? 'text-amber-950'
                          : 'text-zinc-800'
                    "
                  >
                    {{ getBlockSummary(block) }}
                  </p>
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
            </div>
            <div class="mt-2.5 flex flex-wrap gap-1.5">
              <button
                v-for="binding in selectedField.bindings"
                :key="binding.slotId"
                type="button"
                class="rounded-lg border px-2.5 py-1 text-[11px] font-medium transition"
                :class="
                  store.activePageId === binding.pageId
                    ? 'border-amber-400 bg-amber-100/80 text-amber-900'
                    : 'border-stone-300 bg-white text-zinc-700 hover:border-amber-400 hover:text-amber-800'
                "
                @click="store.selectPage(binding.pageId)"
              >
                <span v-if="store.activePageId !== binding.pageId">前往 </span>
                {{ binding.pageLabel }} · {{ binding.slotLabel }}
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>
