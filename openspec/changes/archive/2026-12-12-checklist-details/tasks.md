# Tasks

## 1. Storage

- [x] 1.1 Add `assignee_id`, `due_date` and `done_at` to `item_checklist` (migration 53) and raise `REQUIRED_SCHEMA`.
- [x] 1.2 Validate, write and read the three values; drop a due date that is not a day.

## 2. Behaviour

- [x] 2.1 Stamp `doneAt` on ticking and clear it on unticking.
- [x] 2.2 Add store actions to set or clear a point's person and day.
- [x] 2.3 Show and edit the person and day in the card drawer.

## 3. Documents and checks

- [x] 3.1 Update `docs/data-model-v2.md`.
- [x] 3.2 Run typecheck, lint, tests, spec:validate, scan, portable and docs:check.
