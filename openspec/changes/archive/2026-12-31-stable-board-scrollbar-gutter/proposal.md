# Proposal

## Why

Switching card detail can change board height enough to show or hide the vertical scrollbar. On a
classic-scrollbar platform that changes the available width of every workflow, shifting column
widths even when their floors fit.

## What Changes

- Reserve the vertical scrollbar gutter on the board and management-board scrollers with
  `scrollbar-gutter: stable`.
- Add a browser regression check that column widths stay equal whether the vertical scrollbar is
  present or not.

## Capabilities

### Modified Capabilities

- `board-model`: board vertical scrollbars do not affect page/column layout.

## Impact

- `src/components/BoardView.tsx`, `src/components/ManagementBoard.tsx`, browser test, docs.
