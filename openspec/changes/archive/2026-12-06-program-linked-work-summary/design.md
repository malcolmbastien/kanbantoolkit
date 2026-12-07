# Design

## Context

The program dashboard already has `linkedBoardAttention` for the linked initiatives that need a look. The `Time in column` slot still had a note explaining that cards live elsewhere. The initiative cell used the reserved **Initiative** issue type for every row; the computed Kind was unused.

## Goals / Non-Goals

**Goals:**

- Give a program manager a useful programme-level reading of each linked board.
- Show the board's own Kind where it exists.
- Stop saying "Initiative" when the row is already in an Initiatives table.

**Non-Goals:**

- Reading linked cards.
- Changing the Kind model or resolving a Kind for a board that does not define one.
- Creating a new persisted summary.

## Decisions

- **Linked work is derived per linked board.** For each active `linkedBoardId`, `boardInitiatives` gives its initiatives; `rollupOf(item.id).bucket` gives each one's derived status. The counts are initiative counts, not leaf counts, because the card is about the child initiatives the program depends on.
- **Attention count reuses the linked reading.** The `linkedBoardAttention` rows already carry `boardId`; counting the rows with signals per board gives the number the card says "need attention". One reading supplies both the summary and the list below.
- **The card is the way in.** Choosing a linked board card calls `selectBoard`, so the reader lands on the board that carries the work.
- **Kind replaces the generic type.** `initiativeTypeById` resolves the board-owned Kind across the workspace. A missing Kind is an absence, not a "None" pill, so no badge is drawn. The section heading and the linked board name carry the tracked/linked distinction.
- **No new state.** Every count is computed on render from the graph and the existing attention reading.

## Risks / Trade-offs

- A linked board with no initiatives shows a zero card. That is honest and keeps the link visible.
- The summary counts initiatives, not their leaves, so a deeply nested board is not weighted by work underneath. The linked Needs attention list and the board itself remain the deeper reading.
