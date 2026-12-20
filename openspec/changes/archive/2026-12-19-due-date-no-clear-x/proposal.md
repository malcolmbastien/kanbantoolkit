# Proposal

## Why

The Due field in the card drawer drew a separate X clear button beside the native date input. It
crowded the date field and risked an accidental click; the date picker itself already offers a
way to clear the date.

## What Changes

- Remove the X clear button from the Due field in the card drawer. The field keeps its date input
  and the overdue chip; clearing uses the date picker's Clear date control.

## Capabilities

### Modified Capabilities

- `board-model`: an item's Due field offers no separate X clear button.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
- `docs/using.md` is unchanged; no guide copy named the button
