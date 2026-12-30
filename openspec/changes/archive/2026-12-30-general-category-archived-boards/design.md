# Design

## General category

- `GENERAL_CATEGORY_ID = 'general'` and `GENERAL_CATEGORY_NAME = 'General'` live in
  `src/domain/boardOrganization.ts`. `ensureGeneralCategory` puts General first and folds any
  category named General under that one id. `boardCategoryIdOf` and `boardCategoryName` fall back to
  General rather than a virtual placeholder.
- Store actions initialize General on every new/empty/imported workspace, protect it from rename
  and delete, start new boards in it, and move boards from a deleted category to General. Archived
  boards keep their stored assignment if a category is deleted; their resolved category is General.
- Client migration 53 adds General first, drops legacy unfiled categories/names, and gives every
  board a valid category. SQL migration `0075_general_board_category.sql` does the same for
  workspaces: inserts General first, normalizes its name/position, and points missing, empty,
  unfiled or stale board assignments at General. `REQUIRED_SCHEMA = 75`.
- Server parsing requires General in vocabulary documents, normalizes imported workspaces by
  inserting General and assigning boards to a live category, normalizes design writes with a
  missing/stale category to General, and reads stale assignments as General.

## Archived board view

- `homeArchived` is Workspace Home view state. Every category row in the rail (including General)
  carries an archive icon button showing its archived count and opening
  `view=boards`, that category, and `homeArchived=true`. The live category list shows only
  non-archived boards; the archived view shows only archived boards in that category (respecting the
  kind filter) with their normal factual readings, a `Team/Program/Portfolio — Archived boards`
  title, a back-to-category action, and an **Unarchive** action on each card when permitted.
- The global rail "Archived boards" toggle is removed; Templates, All boards, labels and palette
  category destinations clear `homeArchived`.

## Read-only lock

- Pure helpers in `src/domain/archivedBoard.ts`: `boardIsReadOnly` and `itemOnArchivedBoard`.
- Store: board/lane/flow/property/vocabulary actions check the board first; item content writes
  share one guard in `writeItems` that skips items placed on archived boards; placement and
  relationship actions check both board and item ends; edit/settings/objective modes refuse to open.
  Unarchiving remains allowed.
- UI: `canDesignBoard`/`canAddInitiative` are false on archived boards; create and design actions
  hide; BoardView/Discovery/ManagementBoard pass read-only interactivity; BoardSettings closes and
  is blocked; the board chip says `archived — read-only` with Unarchive; ItemPanel computes
  `boardArchived` from any archived placement, shows a read-only notice, blocks leases/comments and
  disables fields; card menus, bulk actions, timeline date editing, item archive restore and command
  palette writes are closed on archived boards. Archived browser cards open the board read-only and
  offer Unarchive.
- Server: `server/workspace/archived.ts` provides board/item archive queries. Operations
  (create/update/move/commit/promote/parent/link/map/note/attachments) and session item/log/activity
  routes return `409 board_archived` (with the shared sentence) when the target board or item sits
  on an archived board. The structure route compares each archived board with its stored properties,
  flows, lanes and placements; any change, deletion or added placement is refused `409 board_archived`,
  while an unarchive that changes only `archived`/`archivedAt` is accepted. `writeDesign` normalizes
  categories to General.
