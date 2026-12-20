# Proposal

## Why

While the Card filters drawer was open, the floating **Filters active** notice repeated the same
active-filter and shown-card counts already on the drawer's summary. One fact was being said twice
in the same view.

## What Changes

- The floating filter notice appears only while the filter drawer is closed. Opening the drawer
  hides it; closing the drawer with the filter still active brings it back.

## Capabilities

### Modified Capabilities

- `board-model`: the floating filter notice is shown only when the filter drawer is closed.

## Impact

- `src/components/ActiveFilterNotice.tsx`
- `e2e/filters.spec.ts`
- `docs/using.md`, `AGENTS.md`
