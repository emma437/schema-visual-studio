# Schema Visual Studio

> **Visual Config-Driven Schema Studio** — Import Google Sheet / Excel CSVs, validate against Zod schemas in real time, preview live reactive mobile UI with cross-page field reference highlighting, inspect JSON diffs, and export zero-error configs & cleaned CSVs.

## Why This Project?

Product managers and content planners often maintain structured app configs inside spreadsheets (e.g. Google Sheets or Excel), where it is hard to see:
- Which mobile UI screen renders a given column
- How many screens share the same text field
- Whether required fields, lengths, or enum values are valid before shipping

**Schema Visual Studio** decouples the core parsing, validation, reference-tracking, and diffing engine (`src/core/*`) from domain schemas via a **Preset Plugin architecture** (`src/presets/*`). Built-in presets use 100% fictional demo datasets (`exhibition-guide` and `interactive-story`).

## Key Capabilities

- **RFC 4180 CSV Importer & Excel-Ready Export**: Handles UTF-8 BOM, CRLF line endings, quoted commas/newlines, skipped blank lines with exact 1-based spreadsheet line numbers, one-click valid/invalid demo CSVs, and round-trip CSV download (`serializeCsv` with UTF-8 BOM + CRLF for Excel).
- **Real-Time Zod Validator & AI Fix Prompt**: Pinpoints invalid cells by row number and header, preserves valid rows for live preview, and generates a structured AI fix prompt for one-click copy.
- **Bi-Directional Reference Graph & Live Mobile Preview**: Tracks cross-page field usage (`field <-> slot`), highlights shared blocks across mobile screens, auto-switches to off-page fields on click, and jumps back to the input field when clicking a preview block.
- **Base `config.json` Template & JSON Diff Export**: Optionally import an existing `config.json` as a base template to preserve non-tabular singleton settings while updating validated collection rows, inspect recursive diffs (`added` / `removed` / `changed`), and copy or download `config.json`.

## Tech Stack

- **Framework**: Vue 3 (`<script setup lang="ts">`) + Pinia Setup Store
- **Language**: TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`, `vue-tsc --build --force`)
- **Validation**: Zod + `z.infer`
- **Build & Styling**: Vite 6 + Tailwind CSS v4
- **Testing & CI/CD**: Vitest (31 unit tests) + Playwright (4 E2E flows) + ESLint 9 Flat Config + GitHub Actions (5-gate CI & GitHub Pages deploy)

## Project Architecture

```text
schema-visual-studio/
├── .github/workflows/ci.yml      # 5-gate CI (typecheck -> lint -> unit -> e2e -> build) & Pages deploy
├── e2e/
│   └── studio-flow.spec.ts       # Playwright end-to-end user flow tests
├── tests/
│   ├── csvParser.spec.ts         # RFC 4180 parser & serializer round-trip tests
│   ├── validator.spec.ts         # Zod validator, AI prompt & baseConfig preservation tests
│   ├── referenceGraph.spec.ts    # Bi-directional field <-> slot graph tests
│   └── diffEngine.spec.ts        # Recursive JSON diff unit tests
├── src/
│   ├── core/                     # Pure TypeScript engine (zero Vue/DOM dependencies)
│   │   ├── types.ts              # Generics, Discriminated Unions, Preset contracts
│   │   ├── csvParser.ts          # RFC 4180 CSV parser & serializer
│   │   ├── validator.ts          # Zod row/header validator & AI prompt builder
│   │   ├── referenceGraph.ts     # Bi-directional field <-> page slot index
│   │   └── diffEngine.ts         # Recursive JSON diff engine
│   ├── presets/                  # Pluggable domain schemas & fictional demo datasets
│   │   ├── registry.ts           # Preset registry & type-safe export builder
│   │   ├── exhibitionDemo.ts     # Fictional Art Gallery Guide preset
│   │   └── storyDemo.ts          # Fictional Interactive Story preset
│   ├── stores/
│   │   └── studioStore.ts        # Strongly-typed Pinia Setup Store
│   ├── components/
│   │   ├── CsvImporter.vue       # Paste / dropzone CSV importer & sample loaders
│   │   ├── ValidationPanel.vue   # Live Zod issue list & AI fix prompt copy
│   │   ├── FieldEditor.vue       # Live field editor with shared-reference badges
│   │   ├── LiveMobilePreview.vue # Reactive mobile shell with cross-page highlight
│   │   └── JsonDiffModal.vue     # Base config import, diff viewer & config.json export
│   ├── App.vue
│   └── main.ts
└── docs/
    └── architecture-and-design.md
```

## Local Development

```bash
npm install
npm run dev
```

## Quality Gate Scripts

```bash
npm run typecheck   # Strict TypeScript checking via vue-tsc --build --force
npm run lint        # ESLint 9 check across TS & Vue SFCs
npm run test:unit   # Vitest unit tests (pure core logic)
npm run test:e2e    # Playwright E2E tests (critical user flows)
npm run build       # Production Vite bundle
```

## Milestones

- [x] **Studio Shell & Light Workbench**: Strict TypeScript + Vue 3 + Pinia + Tailwind v4 + Zod foundation with light workbench UI
- [x] **Pure Core Engine (TDD)**: RFC 4180 `csvParser` (parse & serialize), Zod `validator` + AI fix prompt, `referenceGraph`, and `diffEngine`
- [x] **Interactive Workbench**: `CsvImporter`, `ValidationPanel`, `FieldEditor`, and bi-directional `LiveMobilePreview`
- [x] **Base Template & Diff Export**: Base `config.json` preservation, recursive diff viewer, `config.json` & Excel-ready CSV export
- [x] **Automated QA & Docs**: 31 Vitest unit tests, 4 Playwright E2E flows, 5-gate CI pipeline, and [architecture notes](docs/architecture-and-design.md)
