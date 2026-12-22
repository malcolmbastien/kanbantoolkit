# Proposal

## Why

- Clicking a warning chip or another control inside the selectable drawer body could leave part of
  its label highlighted, which looks like accidental selection rather than a press.

## What Changes

- Make buttons, summaries and button-role controls unselectable in the base styles, so warning
  chips, priority controls and other actions never select their labels.
- Mark shared card chips and marks as unselectable too: priority marks, tag pills, due chips,
  warning badges, kinds, exit-criteria chips, done stamps and the drawer's people and tag pills.
- Keep form fields, editable text, descriptions and copyable drawer prose selectable.

Out of scope: text inside inputs, card descriptions, comments and log prose, which stay copyable.

## Capabilities

### Modified Capabilities

- `board-model`: controls and badge chips stay out of text selection while copyable content keeps it.

## Impact

- `src/index.css`
- `src/components/ItemPanel.tsx`, `DueChip.tsx`, `PriorityBadge.tsx`, `CardParts.tsx`
- `e2e/drawer.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
