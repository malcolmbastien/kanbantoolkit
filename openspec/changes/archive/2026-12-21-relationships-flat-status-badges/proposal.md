# Proposal

## Why

The Relationships tab scattered coloured dots across chain rows, stage sub-sections, child rows
and dependency rows. Most repeated information the text or a badge already carried, and the
stage sub-sections in **Breaks down into** split one child list into many.

## What Changes

- Remove leading decorative dots from the Relations objective chain, **Breaks down into** child
  rows and dependency/mention rows.
- Render **Breaks down into** as one flat list in stage order without stage sub-sections.
- Every child row keeps its issue-type badge and adds a current-status badge; dependency rows
  keep their existing status badge.

Out of scope: changing which children are listed, filtering, ordering within a stage, avatars or
the progress bar.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: Relationships uses badges instead of decorative dots and lists direct
  children flat with current status.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
