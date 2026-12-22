# Proposal

## Why

- **New card** and **New initiative** stood two pixels taller than **Activity**, **Connections**
  and **Filters** on the board's secondary bar, so the bar read unevenly.

## What Changes

- Match the create buttons, their workflow chooser, and the design actions and Save/Cancel to the
  same 24px control height as Activity, Connections and Filters on a wide secondary bar.
- Keep the tap-target floor on coarse pointers and the existing one-row, min-32px bar layout.

Out of scope: the top bar, phone sheets, button order, labels and permissions.

## Capabilities

### Modified Capabilities

- `board-model`: secondary-bar actions share the reading controls' height.

## Impact

- `src/components/BoardActions.tsx`
- `e2e/topbar.spec.ts`
- `docs/using.md`, `AGENTS.md`
