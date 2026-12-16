# AGENTS.md — Schema Visual Studio

> 給人與 AI 共用的輕量級開發約定。原則：**只記不可違反的邊界、架構分工與驗證指令**。

## 1. 專案定位與範例邊界

- **通用型 Schema 視覺化設定工作台**：CSV 匯入 → Zod 即時驗證 → 跨頁欄位引用追蹤 → 動態手機預覽 → 基底 `config.json` 保留與 JSON Diff / CSV 匯出。
- **範例隔離原則**：本專案內建 Preset（`exhibition-guide`、`interactive-story`）均為獨立虛構範例，核心引擎不得耦合任何特定業務欄位。

## 2. 目錄職責與分層邊界

```mermaid
flowchart LR
  CSV["CSV / 表單輸入"] --> Core["src/core/* (純 TS，無 Vue 依賴)"]
  Preset["src/presets/* (可插拔 Zod Schema + UI 綁定)"] --> Core
  Core --> Store["src/stores/studioStore.ts (Pinia)"]
  Store --> UI["src/components/* + App.vue"]
```

- `src/core/`：**純 TypeScript 邏輯層**（`types.ts`、`csvParser.ts`、`validator.ts`、`referenceGraph.ts`、`diffEngine.ts`），**禁止 import Vue 或瀏覽器 DOM**，確保可直接以 Vitest 單元測試。
- `src/presets/`：可插拔業務定義層（Zod Schema、欄位說明、手機頁面區塊與合法／含錯範例 CSV），核心引擎不得寫死任何特定 Preset 欄位。
- `src/stores/`：Pinia Setup Store，統一管理狀態與衍生計算。
- `src/components/`：UI 呈現與互動元件，避免將所有邏輯堆在單一 `App.vue`。
- `dev-logs/`：本機開發筆記（已列入 `.gitignore`）。

## 3. TypeScript 與程式碼規範

- 嚴守 `tsconfig.app.json` 設定：`strict: true`、`noUncheckedIndexedAccess: true`、`noUnusedLocals: true`。
- **禁止濫用 `any`**；多型 Preset 請優先使用精確聯集型別（如 `AnyStudioPreset`）或泛型約束。
- 介面元件區塊（`PreviewBlock`）採 Discriminated Unions，確保 `switch` 具完整型別推導。
- 每次提交維持小切片、原子化與語意化 Commit Message（`feat:`、`fix:`、`test:`、`style:`、`refactor:`、`docs:`、`chore:`）。

## 4. 視覺與 UI 設計方向

- **風格定位**：清爽高質感亮色專業工具工作台（類 Figma / Linear Light 結構感），搭配微暖白畫布、精細灰線邊框、高對比深炭黑文字，以及溫潤暖橘／琥珀強調色點綴互動焦點。
- **避免**：制式深藍紫霓虹漸層與過度堆砌的 AI 模板卡片感。
- **手機預覽區**：強調真實裝置比例、清晰高亮回饋與跨頁跳轉體驗。

## 5. 每次改動必跑驗證閘門

```bash
npm run typecheck   # vue-tsc --build --force（涵蓋 tsconfig.app.json 與 tsconfig.node.json）
npm run lint        # eslint .
npm run test:unit   # vitest run（純邏輯單元測試）
npm run test:e2e    # playwright test（關鍵使用者流程 E2E）
npm run build       # vite build
```
