# Proposal

## Why

The bulk triage controls were plain text selects, so a person had to read every option and could
not match a priority, type or tag to what the card face shows.

## What Changes

- Type, Priority, Tags and Target dates in the bulk bar carry their familiar cues: type colour and
  icon, priority chevron and tone badge, tag colour and icon, and calendar-tinted date fields.
- Type, Priority and Tags open icon-bearing menus that open above the bottom bar and summarise a
  shared value on the trigger; Escape closes a menu without clearing the selection.
- The same controls work in the handheld selection sheet.

## Capabilities

### Modified Capabilities

- `board-model`: bulk triage controls carry icon, colour and badge cues in their triggers and menus.

## Impact

- `src/components/BulkActions.tsx`
- `e2e/multi-select.spec.ts`, `docs/using.md`
- `openspec/specs/board-model/spec.md`
