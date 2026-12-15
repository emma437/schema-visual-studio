# Schema Visual Studio — 架構與設計筆記

## 1. 問題背景與設計目標

在內容驅動（Config-Driven）的產品開發流程中，企劃常透過試算表（CSV / Google Sheet）維護多頁面設定檔，實務上容易遇到三個痛點：
1. **視覺盲區**：編輯 CSV 時看不出文字實際顯示在哪個手機頁面與區塊。
2. **跨頁共用難以追蹤**：同一個欄位可能同時出現在首頁卡片與詳情頁標題，修改時無法掌握影響範圍。
3. **驗證回饋延遲**：漏填欄位或超過字數限制往往等到打包或上線後才被發現。

**Schema Visual Studio** 以純前端架構將「CSV 解析 → Zod 驗證 → 雙向引用追蹤 → 即時手機預覽 → JSON Diff 匯出」串成單一工作台，並透過可插拔 `Preset` 介面實現核心引擎與業務規則解耦。

---

## 2. 分層架構與依賴邊界

```mermaid
flowchart LR
  Presets["src/presets/* (Schema + 欄位定義 + 範例資料)"] --> Core["src/core/* (純 TS 引擎，零 Vue/DOM 依賴)"]
  Core --> Store["src/stores/studioStore.ts (Pinia Setup Store)"]
  Store --> UI["src/components/* + App.vue"]
```

- **`src/core/`（純 TypeScript 邏輯層）**
  - `csvParser.ts`：RFC 4180 相容解析器，處理 UTF-8 BOM、CRLF、引號逗號／換行跳脫與中段空白列，並保留精準 1-based 試算表列號。
  - `validator.ts`：將解析列映射至 Preset 的 Zod Schema 執行 `safeParse`，保留合法列供即時預覽，並產出含列號與欄位路徑的結構化錯誤與 AI 修正 Prompt。
  - `referenceGraph.ts`：從 `PreviewPage` 與 `PreviewBlock` 建立「欄位 ↔ 預覽區塊」雙向索引，計算跨頁共用欄位與未綁定孤兒欄位。
  - `diffEngine.ts`：遞迴比對匯出前後 JSON 的物件屬性與陣列索引差異（`added` / `removed` / `changed`）。
- **`src/presets/`（可插拔業務定義層）**
  - 以 `StudioPreset<TSchema>` 泛型介面封裝 Zod Schema、欄位規格與預覽頁面結構，透過精確聯集 `AnyStudioPreset` 與 `buildExportJson` 避免使用 `any`。
- **`src/components/`（UI 互動層）**
  - `PreviewBlock` 採用 TypeScript **Discriminated Unions**（`header`、`banner`、`card`、`bodyText`、`actionButton`），確保模板渲染與引用解析具完整型別收斂。

---

## 3. 品質保證與 CI 五道閘門

本專案透過 GitHub Actions（`.github/workflows/ci.yml`）執行五道自動化品質檢查：
1. **TypeScript 嚴格檢查**：`vue-tsc --build --force`（啟用 `strict`、`noUncheckedIndexedAccess`、`noUnusedLocals`）。
2. **程式碼風格檢查**：`eslint .`（0 錯誤、0 警告）。
3. **純邏輯單元測試**：`vitest run`（覆蓋 `csvParser`、`validator`、`referenceGraph`、`diffEngine`）。
4. **端對端關鍵流程測試**：`playwright test`（驗證 Preset 切換、含錯 CSV 跳轉修正、跨頁自動切頁高亮、JSON Diff 檢視）。
5. **正式環境建置**：`vite build`。
