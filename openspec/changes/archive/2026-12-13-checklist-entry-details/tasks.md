# Tasks

## 1. The entry

- [x] 1.1 `ChecklistEntry` gains `assigneeId`, `dueDate`, `doneAt` in `src/domain/types.ts`.
- [x] 1.2 `src/domain/derive.ts`: tick stamps/clears `doneAt` (`now` parameter), plus the assignee and due setters.
- [x] 1.3 Store: `setChecklistEntryAssignee`/`setChecklistEntryDue`; both tick paths stamp.

## 2. Persistence

- [x] 2.1 Migration `0055_checklist_details.sql`, `REQUIRED_SCHEMA` 55 with its comment, migration-list test updated.
- [x] 2.2 Server: parse the three fields in the checklist parser (invalid due dates dropped), read them, write them.
- [x] 2.3 Port the PR's `server/checklist-details.test.ts` round-trip.

## 3. The drawer

- [x] 3.1 Entry row shows assignee initials and due day when set; the calendar button opens the fixed popover (person select, date field with `showPicker`, Clear date, Done) instead of expanding a row.
- [x] 3.2 Docs: `docs/data-model-v2.md` and the checklist mention in `docs/using.md`.

## 4. The proof

- [x] 4.1 Unit: domain tick/untick stamps, assignee/due set and clear; store actions.
- [x] 4.2 E2E: set person and date from the popover, see both on the entry, clear the date.
- [x] 4.3 Full checks per the repo list, plus build and the server smoke for the migration.

## 5. Checks

- [x] 5.1 `npm test`
- [x] 5.2 `npm run typecheck`
- [x] 5.3 `npm run lint`
- [x] 5.4 `npm run spec:validate`
- [x] 5.5 `npm run scan`
- [x] 5.6 `npm run portable`
- [x] 5.7 `npm run build`, `npm run smoke:node`, and the touched e2e specs
