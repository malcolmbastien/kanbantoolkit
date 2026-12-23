# Proposal

## Why

The target dates are a plan, but no write path kept them coherent: a target start after the target
end was stored by the drawer, the bulk bar, the card menu, the v1 API and the workspace item route,
so calendars, timelines and health could read a window that runs backwards. The promise was already
warned when it fell before the plan, but the reason always named the finish even when it preceded
the start too.

## What Changes

- Accept only real `YYYY-MM-DD` calendar days for target start, target end and due date; empty
  clears a date.
- Refuse a target window whose start falls after its end. Equal days remain a one-day window and a
  single side stays open-ended.
- Refuse a reversed bulk target write as a whole, without changing any card in the selection.
- Surface the refusal beside the date fields in the drawer, bulk bar and card menu, while keeping
  the model and server as the doors that enforce the rule.
- Keep the promise separate from the plan: a due date before the target window remains a
  **Due before target** warning, never a refusal, and its reason names the planned start when it
  precedes both target dates and the planned finish (or the only target date) otherwise.
- Keep legacy stored target strings readable; a target write to such an item brings its window
  under the rule.

Out of scope: requiring a due date to fall inside the target window, changing the independent
meaning of due date and target window, rejecting an imported legacy workspace for its stored
target strings, and adding a new date type or calendar library.

## Capabilities

### Modified Capabilities

- `board-model`: item date fields are validated as real days, target windows cannot run backwards
  across any write path, and bulk target writes refuse whole.
- `card-alerts`: the **Due before target** warning names the planned start when the promise
  precedes both target dates.

## Impact

- `src/domain/dates.ts`, `src/domain/due.ts`, `src/domain/timelineLayout.ts`
- `src/store.ts`, `src/components/ItemPanel.tsx`, `src/components/BulkActions.tsx`,
  `src/components/CardMenu.tsx`
- `server/operations/items.ts`, `server/workspace/routes.ts`
- `AGENTS.md`, `docs/using.md`, `docs/reading-a-board.md`, `docs/warnings.md`, `docs/rest-api.md`,
  `docs/mcp.md`
