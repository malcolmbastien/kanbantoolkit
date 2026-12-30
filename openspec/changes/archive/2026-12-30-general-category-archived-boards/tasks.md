# Tasks

## 1. General category

- [x] 1.1 Replace the virtual Uncategorized helpers with built-in `General` in `boardOrganization.ts`, demo seed, workspace vocabulary, store actions and client migration 53; add domain/store tests.
- [x] 1.2 Add SQL migration `0075_general_board_category.sql` and require schema 75; normalize vocabulary/design/import/read validation and server reports on General; add server tests.
- [x] 1.3 Update Workspace Home rail/card/title/menu behavior for General; keep General unrenameable and undeletable.

## 2. Category archived boards

- [x] 2.1 Add `homeArchived` view state and per-category archive buttons with counts, including General.
- [x] 2.2 Build the category-scoped archived board view with read-only cards, back-to-category action and Unarchive action; remove the global archived toggle and exclude archived boards from live lists/favourites.
- [x] 2.3 Update browser coverage for General and archived browsing/unarchiving.

## 3. Archived boards are read-only

- [x] 3.1 Add pure archived-board lock helpers and enforce the lock across store board/property/flow/lane/item/placement/relationship actions; add store tests.
- [x] 3.2 Close board/lane/card/settings/menu/timeline/palette editing in the UI while keeping archived boards readable with an explicit read-only state.
- [x] 3.3 Refuse archived-board design, item, note, attachment and activity writes on the server (`409 board_archived`) while allowing unarchive-only transitions; add server tests.

## 4. Finish

- [x] 4.1 Update docs (`using.md`, `board-types.md`, `data-model-v2.md`), `AGENTS.md` and OpenSpec main specs.
- [x] 4.2 Run targeted unit/server tests, targeted browser specs, typecheck, lint, spec:validate, docs:check, scan, portable and relevant build/size checks.
