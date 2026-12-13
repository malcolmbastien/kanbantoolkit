# Tasks

## 1. The reading

- [x] 1.1 `lateSubtasks(item, now)` in `src/domain/due.ts`: open entries whose day `dueState` calls overdue; ticked or dateless entries never appear.
- [x] 1.2 Unit tests in `src/domain/due.test.ts` for the helper's edges.

## 2. The warning

- [x] 2.1 The `lateSubtask` signal in `attentionSignals`, its count and its attention-band tile.
- [x] 2.2 The same mark in `cardAttention`, so Summary and Mini carry it.
- [x] 2.3 The drawer's sub-task row shows the late reading at its day while open and late.
- [x] 2.4 Unit tests: the signal fires only for an open, past-due sub-task, and counts them.

## 3. The name

- [x] 3.1 Drawer section **Sub-tasks**; card foot and wide-card titles say Sub-tasks.
- [x] 3.2 `docs/using.md` follows.
- [x] 3.3 E2E: the foot title and the drawer heading read Sub-tasks; a seeded late sub-task warns in the drawer.

## 4. Checks

- [x] 4.1 `npm test`
- [x] 4.2 `npm run typecheck`
- [x] 4.3 `npm run lint`
- [x] 4.4 `npm run spec:validate`
- [x] 4.5 `npm run scan`
- [x] 4.6 `npm run portable`
- [x] 4.7 `npm run docs:check` and the touched e2e specs
