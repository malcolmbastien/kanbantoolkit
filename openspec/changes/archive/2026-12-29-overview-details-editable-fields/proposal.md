# Proposal

## Why

Expanding Overview Details must not duplicate the cell's facts as a second writable copy beneath the
read-only summary. Keeping the summary visible while the fields expand showed every populated fact
twice. Replacing it with a differently arranged form also made the information appear to change.

## What Changes

- Collapse away the read-only summary facts while Details is expanded, so no fact is shown twice.
- Render the editable fields in the same order and grouping as the summary, turning the displayed
  facts into their editable versions in place and adding any unset optional fields.
- Combine Status and column into one editable field, and show Target start, Target end and an
  initiative's Category in the summary so the summary and fields use the same labels.

Out of scope: changing field validation, disabled states, menu behaviour or other drawer tabs.

## Capabilities

### Modified Capabilities

- `board-model`: Overview Details expands into the editable version of its summary facts plus unset fields.

## Impact

- `src/components/ItemPanel.tsx`, `src/index.css`
- `e2e/drawer.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`
