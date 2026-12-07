# Schema Visual Studio

> **Visual Config-Driven Schema Studio** — Import Google Sheet CSVs, validate against Zod schemas in real time, preview live reactive mobile UI with cross-page field reference highlighting, inspect JSON diffs, and export zero-error configs.

## Why This Project?

Product managers and content planners often maintain structured app configs inside spreadsheets (e.g. Google Sheets), where it is hard to see:
- Which mobile UI screen renders a given column
- How many screens share the same text field
- Whether required fields, lengths, or enum values are valid before shipping

**Schema Visual Studio** decouples the core validation/preview engine from domain schemas via a **Preset Plugin architecture**. Built-in presets use 100% fictional demo datasets (`exhibition-guide` and `interactive-story`).

## Tech Stack

- **Framework**: Vue 3 (`<script setup lang="ts">`) + Pinia Setup Store
- **Language**: TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`, `vue-tsc --noEmit`)
- **Validation**: Zod + `z.infer`
- **Build & Styling**: Vite 6 + Tailwind CSS v4
- **Quality & CI/CD**: ESLint 9 Flat Config + GitHub Actions (automated quality gates & GitHub Pages deploy)

## Project Architecture

```text
schema-visual-studio/
├── .github/workflows/ci.yml      # Automated quality gates & GitHub Pages deployment
├── src/
│   ├── core/
│   │   └── types.ts              # Generics, Discriminated Unions, Preset contracts
│   ├── presets/
│   │   ├── registry.ts           # Plugin preset registry
│   │   ├── exhibitionDemo.ts     # Fictional Art Gallery Guide preset
│   │   └── storyDemo.ts          # Fictional Interactive Story preset
│   ├── stores/
│   │   └── studioStore.ts        # Strongly-typed Pinia Setup Store
│   ├── App.vue                   # Studio shell & interactive preview wireframe
│   └── main.ts
└── docs/                         # Technical design & retrospective notes
```

## Local Development

```bash
npm install
npm run dev
```

## Quality Gate Scripts

```bash
npm run typecheck   # Strict TypeScript checking via vue-tsc --noEmit
npm run lint        # ESLint 9 check across TS & Vue SFCs
npm run build       # Production Vite bundle
```

## Roadmap

- [x] **Week 1**: Strict TypeScript + Vue 3 + Pinia + Tailwind + Zod skeleton, fictional Preset contracts, GitHub Actions CI & Pages deployment
- [ ] **Week 2**: CSV importer & inline editor, real-time Zod validator with AI fix prompt export, bi-directional Reference Graph & live interactive mobile preview, JSON Diff export modal
- [ ] **Week 3**: Vitest unit tests (core engine coverage) & Playwright E2E flows integrated into the 5-gate CI pipeline
- [ ] **Week 4**: Technical architecture write-ups & portfolio polish
