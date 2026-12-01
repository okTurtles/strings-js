# Repository Guidelines

> This file is a high-level project overview (table of contents) and project Gotchas. Keep additions at that level: name the module, file, or rule in a short line. Never nitty-gritty details, those belong in code docstrings, comments, tests, etc.

## Project Overview

`@okturtles/strings` is the runtime half of the `strings` i18n workflow. Source text stays in code as English keys (`L('Hello')`, `<i18n>Hello</i18n>`).

- The external extractor ([okTurtles/strings](https://github.com/okTurtles/strings), OCaml, not in this repo) reads the code. It writes `strings/<language>.strings` for translators (`french.strings`) and `strings/<language>.json` (flat `{ key: translation }`) for apps.
- This package loads those JSON tables and translates at runtime.
- Entry points: core (`.`), Vue 3 (`./vue`), Vue 2 (`./vue2`), Astro (`./astro`). ESM only. No runtime dependencies. `vue` and `astro` are optional peer dependencies.

## Architecture & Data Flow

```mermaid
flowchart LR
  App["app loaders<br/>fr: () => import('./strings/french.json')"] --> STL[setTranslationLoaders]
  STL --> Load["loadTranslationTable / setLanguage"]
  Load --> Tables[("tables cache<br/>src/index.ts")]
  Tables --> L["L() — global currentTable"]
  Tables --> UT["useTranslation(lang) — bound translator"]
  L --> Adapters["vue.ts · vue2.ts · I18n.astro"]
  UT --> Adapters
```

- **Core state is module-level in `src/index.ts`** (`loaders`, `tables`, `loadingTables`, `currentTable`). All adapters re-export the core. An app must load only one copy of the module. If not, the Astro middleware and `<I18n>` get separate caches.
- **Lookup order:** key as written → normalized key (trailing space and newline indentation removed) → the key itself (English). Then `template()` fills `{name}` / `{0}`. Then whitespace before `; : ? !` becomes U+00A0 (all languages).
- **No throw on lookup.** Missing key → key. Missing arg → `''`. Unknown language → English. Loader rejections do propagate from `setLanguage()` / `loadTranslationTable()`. In-flight loads are shared. A failed load can retry. In `setLanguage()`, the last call wins.
- **`L` is not reactive.** It reads the global `currentTable`. Use `useTranslation(lang)` for per-request or per-user language (server side, Astro).
- **HTML is not escaped.** Components insert translations as raw HTML (`innerHTML` / `set:html`). `args` go in as-is. `LTags('b')` gives `{b_}` / `{_b}` tag placeholders and `{br_}`.
- **Adapters duplicate component logic.** A behavior change to `<i18n>` usually touches all three:
  - `src/vue.ts`: `I18n` component, `StringsPlugin`, `useL()` / `LKey` (per-app translator through provide/inject). Augments `ComponentCustomProperties`.
  - `src/vue2.ts`: plugin sets `Vue.prototype.L` / `LTags` and registers functional `i18n`. Has `sanitize` option and `compile` prop. It never imports `vue`: types are structural, and the constructor comes from `Vue.use`.
  - `src/astro/I18n.astro`: locale order is `locale` prop → `Astro.locals.locale` → `Astro.currentLocale`. It loads nothing. Apps load tables in middleware (example: `test/fixtures/astro-site/src/middleware.ts`).

## Key Directories

| Path | Purpose |
|---|---|
| `src/` | Library source. Unit tests sit next to each entry (`<entry>.test.ts`). |
| `src/astro/` | Astro entry, `I18n.astro`, and `astro.d.ts` (typecheck only, not shipped). |
| `test/` | Shared test setup: `dom.ts` (happy-dom), `vue2.d.ts` (types for the Vue 2 alias). |
| `test/e2e/` | E2E tests, `setup.ts` (global setup), `helpers.ts`, `extractor.ts` (downloads the extractor). |
| `test/fixtures/` | Sample consumer apps: `js-app`, `ts-app`, `astro-site`. |
| `dist/` | Build output. Gitignored. Rebuilt by `npm pack` and e2e runs. |
| `.agents/` | Local agent workspace (tasks, reviews, notes). Separate git repo, gitignored by the main repo. |

## Development Commands

```sh
npm ci
npm run build        # rm -rf dist && tsc -p tsconfig.build.json && cp src/astro/I18n.astro dist/astro/
npm run typecheck    # tsc -p tsconfig.json (src, tests, e2e; not fixtures)
npm run lint         # eslint . (neostandard)
npm run test:unit    # node --test 'src/**/*.test.ts'
npm run test:e2e     # packs dist/, runs fixtures with the real extractor
npm test             # unit, then e2e

node --test src/vue2.test.ts                                        # one unit file
node --test --test-name-pattern='setLanguage' src/index.test.ts     # one test by name
node --test --test-global-setup=test/e2e/setup.ts test/e2e/js-app.test.ts   # one e2e file (setup flag required)
```

CI (`.github/workflows/test.yml`) order: `npm ci` → lint → typecheck → test:unit → test:e2e.

## Code Conventions & Common Patterns

- **Style:** neostandard with `ts: true`. No semicolons, single quotes, 2-space indent, space before function parens (`function L (key: string)`).
- **TypeScript rules from `tsconfig.json`** (Node runs `.ts` by type stripping, so these are hard limits):
  - Erasable syntax only: no `enum`, runtime `namespace`, or parameter properties.
  - Type-only imports use `import type` or inline `type` (`verbatimModuleSyntax`).
  - Relative imports in `.ts` files use the `.ts` extension (`'./index.ts'`). tsc rewrites them to `.js`.
  - Exception: `I18n.astro` imports `'../index.js'`. The build copies it as-is into `dist/astro/`. Do not change it to `.ts`.
  - Target and lib are ES2020. Do not use ES2021+ built-ins.
  - Shipped `src/` must not use Node APIs (`tsconfig.build.json` sets `types: []`).
- **No side effects at module top** in library code (`"sideEffects": false`). Apps call `setTranslationLoaders()`, not the library.
- **Types:** `unknown` over `any`. Use small structural types where framework versions differ (`vue2.ts`).
- **Naming:** `L`, `LTags` (legacy uppercase names from Group Income), `I18n` component (Vue 3, Astro), `i18n` registration (Vue 2), `useX` for composables, `Translation*` types, `Strings*Options` for plugin options.
- **Async:** loaders are `() => Promise<TranslationTable | null | undefined>`. `null` / `undefined` means an empty table.
- **Comments** explain quirks next to the code (key normalization, NBSP, empty `class`, Vue 2 timers). Keep that pattern.

## Important Files

| File | Role |
|---|---|
| `src/index.ts` | Core: `L`, `LTags`, `template`, `setTranslationLoaders`, `loadTranslationTable`, `setLanguage`, `useTranslation`, types. |
| `src/vue.ts` | Vue 3 adapter. |
| `src/vue2.ts` | Vue 2 adapter. |
| `src/astro/index.ts`, `src/astro/I18n.astro` | Astro adapter. The `.astro` file is copied, not compiled. |
| `package.json` | `exports` map, `files`, peer deps, scripts. `prepack` runs `build`. |
| `tsconfig.json` / `tsconfig.build.json` | Typecheck config (no emit) / build config (emits `.js` + `.d.ts` from `src/`, excludes tests). |
| `eslint.config.js` | Flat config. Ignores come from `.gitignore`. |
| `test/e2e/extractor.ts` | Pinned extractor version (`2.3.2`) and sha256 per platform. |
| `README.md` | Public API docs for every entry point and framework setup. |

## Runtime/Tooling Preferences

- **Node 24** (CI). Node runs `.ts` directly. No `tsx`, `ts-node`, or loader. `--test-global-setup` needs Node 24+.
- **npm only** (`package-lock.json`). `.npmrc` has `save-exact=true`: dev dependencies are exact pins.
- TypeScript is pinned to `6.0.3`. Check typescript-eslint support before you bump it.
- Vue 2 is a dev dependency alias: `"vue2": "npm:vue@2.7.16"`. `vue` is Vue 3.
- `build` uses `rm -rf` and `cp`: it needs a POSIX shell.
- E2E needs network on the first run. The extractor downloads from GitHub releases into `node_modules/.cache/strings-extractor/<version>/`. Platforms: linux-x64, linux-arm64, darwin-arm64 only.

## Testing & QA

- **Framework:** `node:test` + `node:assert/strict`. Mocks use `t.mock.fn` / `mock.method`. No other test libraries.
- **Naming:** `src/<entry>.test.ts`. Use `<entry>.dom.test.ts` for tests that need a DOM. `describe` names an export. `it` states one behavior.
- **DOM:** `import '../test/dom.ts'` must be the first import, before any Vue import.
- **Isolation:** each test file runs in its own process. Inside `src/index.test.ts`, `freshCore()` imports `./index.ts?instance=N` for an empty core state.
- **Vue 2:** tests import `vue2/dist/vue.common.dev.js` (full build with compiler). Any Vue warning fails the test.
- **E2E flow:** `setup.ts` runs `npm pack` (this rebuilds `dist/`). Each test copies a fixture to `test/e2e/work/<name>`, unpacks the tarball into its `node_modules`, runs the extractor on `src/`, then runs the app (`node`, `tsc`, or `astro build`). E2E tests the packed `dist/`, not `src/`.
  - `ts-app/src/type-checks.ts` checks the public types with `@ts-expect-error` under `skipLibCheck: false`.
  - Fixture code must parse with extractor 2.3.2: no top-level `await` and no import attributes in `.js`.
- **Coverage:** no tool or threshold. Add a unit test in the matching `src/*.test.ts` for new behavior. Add e2e coverage when packaging, exports, types, or the extractor contract changes.
- **Before you finish:** `npm run lint && npm run typecheck && npm run test:unit`. Also run `npm run test:e2e` when you change adapters, `package.json`, build config, or `I18n.astro`.

## Gotchas

- `I18n.astro` is not checked by `tsc` or ESLint. Only the e2e `astro-site` build exercises it.
- The extractor reads only literal `L('...')` calls and `<i18n>` / `<I18n>` slot text. It does not read `L(variable)`, template literals, `this.L(...)`, or the `text` prop.
- The extractor exits 0 on parse errors. `extractStrings()` in `test/e2e/helpers.ts` checks stderr for `❌`.
- Do not run the extractor in the repo root. It writes a `strings/` directory.
- `README.md` documents each entry point, component props, and the extractor version. Update it when exports or props change. Keep it generic: consumer project names go only in "Real-world Examples".
- When you change the extractor version, update `extractorVersion` and all three sha256 values in `test/e2e/extractor.ts`, and the version named in the `README.md` extraction rules.
