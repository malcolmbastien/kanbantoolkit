# Tasks

## 1. The rule

- [x] 1.1 Add the due-before-target reading to `src/domain/due.ts`, beside `lateStartDay`, with unit tests for before/on/after, start-only, no-target and unparseable dates.

## 2. The drawer

- [x] 2.1 Compose the warning in `useItemWarnings` from the `due.ts` rule, for a card's own warning list and an initiative's own list alike.

## 3. The proof

- [x] 3.1 Extend the drawer e2e with the warning on a card whose promise undercuts its plan.
- [x] 3.2 Update `docs/warnings.md`.

## 4. Checks

- [x] 4.1 `npm test`
- [x] 4.2 `npm run typecheck`
- [x] 4.3 `npm run lint`
- [x] 4.4 `npm run spec:validate`
- [x] 4.5 `npm run scan`
- [x] 4.6 `npm run portable`
