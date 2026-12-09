# AGENTS.md — Schema Visual Studio

> 給人與 AI 共用的輕量級開發約定。原則：**只記不可違反的邊界、架構分工與驗證指令**；不維護會過期的流水帳，未實作的功能用簡潔 Mermaid 圖對齊即可。

## 1. 專案定位與 NDA 紅線

- **公開作品集專案（Public Repo）**：通用型 Schema 視覺化設定工作台（CSV 匯入 → Zod 即時驗證 → 跨頁欄位引用追蹤 → 動態手機預覽 → JSON Diff 匯出）。
- **嚴格隔離原則**：本專案只使用 100% 虛構範例 Preset（`exhibition-guide`、`interactive-story`），**禁止寫入任何真實公司名稱、客戶名稱、內部欄位命名、截圖或公司信箱**。
- **Git 身分**：本 Repo 僅使用 local git config 的個人 GitHub 隱藏信箱，不可使用公司信箱 commit。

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
- `dev-logs/`：本機開發筆記（已列入 `.gitignore`，不推上公開 Repo）。

## 3. TypeScript 與程式碼規範

- 嚴守 `tsconfig.app.json` 設定：`strict: true`、`noUncheckedIndexedAccess: true`、`noUnusedLocals: true`。
- **禁止濫用 `any`**；多型 Preset 請優先使用精確聯集型別（如 `AnyStudioPreset`）或泛型約束。
- 介面元件區塊（`PreviewBlock`）採 Discriminated Unions，確保 `switch` 具完整型別推導。
- 每次提交維持小切片、原子化與語意化 Commit Message（`feat:`、`fix:`、`test:`、`style:`、`refactor:`、`docs:`、`chore:`）。

## 4. 視覺與 UI 設計方向（v1）

- **風格定位**：清爽高質感亮色專業工具工作台（類 Figma / Linear Light 結構感），搭配微暖白畫布、精細灰線邊框、高對比深炭黑文字，以及溫潤暖橘／琥珀強調色點綴互動焦點。
- **避免**：制式深藍紫霓虹漸層與過度堆砌的 AI 模板卡片感。
- **手機預覽區**：強調真實裝置比例、清晰高亮回饋與跨頁跳轉體驗。

## 5. 每次改動必跑驗證閘門

```bash
npm run typecheck   # vue-tsc --build --force（涵蓋 tsconfig.app.json 與 tsconfig.node.json）
npm run lint        # eslint .
npm run test:unit   # vitest run（純邏輯單元測試）
npm run build       # vite build
```

> 後續接入 Playwright（`npm run test:e2e`）時，將同步補進此清單與 `.github/workflows/ci.yml`。

## 6. 尚未實作之核心功能藍圖（待切片推進）

```mermaid
flowchart TD
  S1["切片 1：亮色工作台視覺重設"] --> S2["切片 2：安裝 Vitest + TDD 實作 csvParser"]
  S2 --> S3["切片 3：TDD 實作 Zod validator + 錯誤清單"]
  S3 --> S4["切片 4：TDD 實作 referenceGraph + diffEngine"]
  S4 --> S5["切片 5：LiveMobilePreview 雙向互動 + FieldEditor + CsvImporter"]
  S5 --> S6["切片 6：JsonDiffModal 差異檢視與匯出"]
  S6 --> S7["切片 7：Playwright E2E 關鍵流程測試 + 精簡技術筆記"]
```
