# Design

## Domain rules

`src/domain/dates.ts` owns two pure helpers. `isIsoDay` checks the shape and round-trips the
calendar date so impossible days such as `2026-02-30` fail. `targetWindowReversed` answers only
when both sides are real days and the start is later than the end; one side missing is open-ended
and equal days are a one-day window.

`dueBeforeTarget` in `src/domain/due.ts` remains the single reading of an early promise. With an
ordered window it names the planned start when the due date precedes both dates, and the planned
finish when it falls inside the window; with only a start it names that start. A legacy reversed
window keeps the old finish comparison so no new warning is invented. The timeline calls the same
helper with the span dates it has already normalised, so its bar and the drawer's warning agree.

## Write doors

- `setItemFields` and the bulk `setItemsTargetStart`/`setItemsTargetEnd` return a boolean. A
  reversed or malformed target date is refused before the store changes; a bulk write refuses the
  whole selection if any selected item would reverse.
- `setDueDate` and `setItemsDueDate` require a real day or empty.
- The drawer, bulk bar and card menu keep their local error state, show the reason inline, and do
  not close the card-menu flyout when a write is refused. The date inputs also carry `min`/`max`
  hints for the browser, but those are hints only.
- `createItem` and `updateItem` validate real days and the resulting target window before writing
  and answer `422 invalid`. The workspace item route validates the same rule when a target date
  changes, so an old stored row with legacy strings is not blocked from unrelated edits.
- `parseWorkspace` keeps its legacy tolerance for target strings; imports are not rejected for old
  data.

## Promise versus plan

A due date is never required to fall inside the target window. It is a real day when stored, and
the existing **Due before target** warning covers a promise before the plan without blocking any
write or move.
