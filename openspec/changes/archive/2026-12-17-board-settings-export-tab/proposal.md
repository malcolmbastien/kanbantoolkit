# Proposal

## Why

The CSV export is a rarely used read of a board, and it sat among General's identity fields and
policies. Moving it to its own tab keeps General focused and gives export a quiet place of its own.

## What Changes

- Team boards add an **Export** tab at the end of Board settings holding **Export CSV**, with a
  short explanation; General no longer carries export.
- The modal keeps its fixed size across the new tab.
- Program and portfolio tabs are unchanged (they have no board cards CSV export).

## Capabilities

### Modified Capabilities

- `board-model`: board CSV export moves to its own Export tab on team boards.

## Impact

- `src/components/BoardSettings.tsx`
- `e2e/settings.spec.ts`, `e2e/design.spec.ts`, `e2e/phone/views.spec.ts`
- `docs/using.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
