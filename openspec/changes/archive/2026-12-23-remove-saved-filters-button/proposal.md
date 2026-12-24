# Proposal

## Why

The Saved filters control in the secondary bar adds another bar action beside Filters. Saved
presets are already reached from the Card filters drawer, and the bar should keep only the standard
Filters control.

## What Changes

- Remove the Saved filters button, its anchored menu, its phone menu sheet and the Manage filters…
  action from the team board secondary bar.
- Keep saved filters in the Card filters drawer, including active highlighting, applying, clearing,
  saving and deleting.
- Keep the Date created filter and always-selectable filter choices unchanged.

Out of scope: changing how saved filters are stored, applied or managed in the drawer, and changing
the date created or selectable-option behavior.

## Capabilities

### Modified Capabilities

- `board-model`: removes the Saved filters control from the secondary bar.

## Impact

- `src/components/BoardView.tsx`, `src/components/SavedFiltersMenu.tsx` (removed)
- `e2e/filters.spec.ts`, `e2e/phone/toolbar.spec.ts`
- `AGENTS.md`, `docs/using.md`, `docs/reading-a-board.md`
