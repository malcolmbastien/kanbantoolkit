# Tasks

## 1. The picker

- [x] 1.1 `DatePickerPopover`: clamped/flipped fixed panel, one-month grid with today/selected states, month arrows, Clear date and Today in the footer, Escape/outside/scroll dismissal with focus returned.
- [x] 1.2 Checklist entry: the calendar button opens it (no overlay input); picking a day sets the due date and closes; the clear × beside a set day stays.

## 2. The proof

- [x] 2.1 E2E: pick a day from the popover (asserting it renders inside the viewport), clear it from the footer.
- [x] 2.2 Visual check with an entry at the bottom of the drawer.

## 3. Checks

- [x] 3.1 `npm test`
- [x] 3.2 `npm run typecheck`
- [x] 3.3 `npm run lint`
- [x] 3.4 `npm run spec:validate`
- [x] 3.5 `npm run scan`
- [x] 3.6 `npm run portable`
- [x] 3.7 `npm run build` and the drawer e2e spec
