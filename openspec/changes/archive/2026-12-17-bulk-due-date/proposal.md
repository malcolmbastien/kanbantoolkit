# Proposal

## Why

Bulk triage could set priority, tags and the target window, but not the card’s one-day due date.
Moving a promise across a selection therefore still meant opening each card.

## What Changes

- The Triage group gains a **Due** field with the same calendar cue and rose highlight as a set
  promise, setting or clearing the due date on every selected item.
- The store rejects a non-day value and keeps the promise only when it changes.

## Capabilities

### Modified Capabilities

- `board-model`: bulk triage sets or clears a due date across the selection.

## Impact

- `src/store.ts`, `src/components/BulkActions.tsx`
- `src/store.test.ts`, `e2e/multi-select.spec.ts`, `docs/using.md`
- `openspec/specs/board-model/spec.md`
