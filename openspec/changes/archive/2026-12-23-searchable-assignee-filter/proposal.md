# Proposal

## Why

The card filters drawer lists every workspace person as a permanent checkbox. An instance can have
many people, so the assignee section becomes long, heavy and hard to scan.

## What Changes

- Replace the permanent assignee checklist with a searchable person picker.
- Show chosen assignees as removable chips inside the same field, and keep **Unassigned** as a
  composing choice beside it.
- Cap the picker's visible results while offering a hint to type to narrow, so large directories
  stay manageable.
- Support legacy/removed assignee ids as removable "Former member" chips.

Out of scope: changing filter semantics, saved-filter storage, or other filter sections; the Board
Search view's person select stays as it is.

## Capabilities

### Modified Capabilities

- `board-model`: the assignee filter uses a searchable picker with removable chips and capped
  results instead of a permanent people checklist.

## Impact

- `src/components/PersonPicker.tsx`, `src/components/FilterPanel.tsx`
- `e2e/filters.spec.ts`, `e2e/phone/panels.spec.ts`
- `AGENTS.md`, `docs/using.md`
