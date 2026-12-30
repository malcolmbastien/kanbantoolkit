# Tasks

## 1. Model, persistence and sync

- [x] 1.1 Add `BoardCategory` and `BoardLabel` types, `Board.boardCategoryId` and `Board.labelIds`, and pure helpers in `src/domain/boardOrganization.ts`; verify with domain tests for Unfiled fallback, pruning, filtering and uniqueness.
- [x] 1.2 Add store actions for adding/renaming/deleting categories and labels and assigning a board's category/labels; bump `PERSIST_VERSION` to 52 with a migration; verify `src/store.test.ts` and migration tests.
- [x] 1.3 Extend the vocabulary document and sync (`src/lib/vocabularySync.ts`, `src/lib/workspaceSync.ts`, `server/workspace/*`, `/api/v1` and MCP) with categories and labels, and carry board assignments on the design write; verify sync, validation, permissions and server workspace tests.
- [x] 1.4 Add migration `0074` and `REQUIRED_SCHEMA = 74` for category/label tables and board columns, plus import/export round-trip and docs updates; verify server migration, import/export and docs checks.
- [x] 1.5 Seed representative demo categories and context labels while leaving existing/imported workspaces empty; verify seed/fixture tests.

## 2. Workspace Home domain and presentation

- [x] 2.1 Add `src/domain/homeReadings.ts` for the fixed factual card/list reading pattern and shared board-kind presentation map; verify unit tests for work and portfolio readings including zeroes.
- [x] 2.2 Add home colour tokens in `src/index.css` and `src/dark.css` (canvas, rail, Favorites panel, kind accents, reading-cell tints) and keep `legibility.test.ts` green.
- [x] 2.3 Rebuild `BoardWorkspace` and extract `BoardCard`/`BoardList` home components with left rail, Favorites 2-column cards, All boards 3-column dense cards, List view, type/kind filters, active filter chips and URL view state; verify `e2e/home.spec.ts` and dark/light coverage.

## 3. Categories, labels and templates management

- [x] 3.1 Add category and label rail sections with create, rename, recolour (labels), delete and Unfiled rules, gated by `board.design`; add board card organization pickers; verify permission and management browser tests.
- [x] 3.2 Add the Templates destination in the rail with compact coloured template cards, type filter, template menu (Open design, Duplicate, Rename, Delete) and existing use/preview flows; verify `e2e/workspace.spec.ts` and `e2e/home.spec.ts`.
- [x] 3.3 Update `docs/using.md`, `docs/board-types.md`, `docs/data-model-v2.md`, `docs/rest-api.md`, `docs/mcp.md`, `AGENTS.md` and OpenSpec delta bodies for Categories/Labels, templates management and home readings; verify `npm run docs:check` and `npm run spec:validate`.

## 4. Finish

- [x] 4.1 Add phone and accessibility coverage for the home rail, cards/list, filters, Favorites and template management; verify `e2e/phone/*.spec.ts` and `e2e/a11y.spec.ts`.
- [x] 4.2 Run repository checks and full affected browser suites; verify `npm run typecheck`, `npm run lint`, `npm test`, `npm run scan`, `npm run portable`, `npm run spec:validate`, `npm run docs:check`, `e2e/home.spec.ts`, `e2e/workspace.spec.ts`, `e2e/phone/views.spec.ts`, and `e2e/a11y.spec.ts`.
