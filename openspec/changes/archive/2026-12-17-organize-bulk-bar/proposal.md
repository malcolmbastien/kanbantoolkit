# Proposal

## Why

The bulk bar had grown into one continuous row of controls, making it hard to tell movement,
triage, organisation and filing apart at a glance.

## What Changes

- The desktop multi-select bar puts its selection count and **Clear selection** in a header row.
- Below it, actions are grouped into named cards: **Move** (lane, board), **Triage** (type,
  priority, tags, target dates), **Organize** (roll up to, assign) and **File** (discard/archive,
  delete).
- The handheld selection sheet uses the same labelled groups; triage menus render above the fixed
  bar without clipping and keep Escape and outside-press dismissal.

## Capabilities

### Modified Capabilities

- `board-model`: the bulk bar is organised into named action groups in both desktop and sheet layouts.

## Impact

- `src/components/BulkActions.tsx`, `src/App.tsx`
- `e2e/multi-select.spec.ts`, `docs/using.md`
- `openspec/specs/board-model/spec.md`
