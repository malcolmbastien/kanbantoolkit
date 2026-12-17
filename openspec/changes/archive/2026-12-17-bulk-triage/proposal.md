# Proposal

## Why

Triage means setting the same priority, tag or target window on several cards at once. The bulk bar
already handled move, type, assignee, parent and archive, so priority, tags and target dates were
the missing repetitive edits.

## What Changes

- The multi-select bar can set or clear priority, add one of the board’s tags or clear tags, and
  set or clear target start and end dates for the selected items.
- A tag from another board is refused, adding a tag twice is a no-op, and only the selected items
  change; status, rollup, WIP, dependencies and metrics are untouched.

## Capabilities

### Modified Capabilities

- `board-model`: the bulk bar edits priority, tags and target dates across a selection.

## Impact

- `src/store.ts`, `src/components/BulkActions.tsx`
- Store and Playwright tests, docs, `openspec/specs/board-model/spec.md`
