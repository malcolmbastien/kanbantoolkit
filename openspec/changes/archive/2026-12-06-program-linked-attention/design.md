# Design

## Context

`boardAttention` reads the population a board renders: cards on a team board, and its own initiatives on a coordination board. The dashboard also uses it, which made a program show its own initiatives twice. The board renders linked boards as bands, but the dashboard had no reading of their initiatives.

## Goals / Non-Goals

**Goals:**

- Keep the program's own Initiatives table distinct from linked work.
- Give the program a useful attention list drawn from the linked boards.
- Keep the workspace card and API semantics unchanged.
- Keep the portfolio filter and the team card list as they are.

**Non-Goals:**

- Changing `boardAttention` for the workspace card or `/attention`.
- Reading cards from linked team boards.
- Changing any health or attention rule.

## Decisions

- **A separate `linkedBoardAttention`.** It returns population `linked`, built from the active boards in `linkedBoardIds`. `boardAttention` keeps its own-initiative population, so the workspace card and API do not silently change.
- **Direct linked boards only.** Each linked board is read through `boardInitiatives`, the same population its band shows. A linked board that is itself a program contributes its own initiatives, not its bands again.
- **Exclude the program's own work.** An initiative placed on the program is tracked work even if a linked board also carries it; it is removed from the linked list so the two tables cannot repeat a row.
- **The linked row carries its board.** `AttentionRow.boardId` lets the table name the linked board and navigate there; a row from the current board is unchanged.
- **The dashboard chooses the reading.** A program uses `linkedBoardAttention`; a portfolio and a team keep `boardAttention`. The portfolio's attention population is still its own initiatives, so the existing filter remains.

## Risks / Trade-offs

- A linked board with no initiatives shows nothing under Needs attention. That is the truth of the link, not an empty state to invent.
- A linked initiative is read from the board that carries it; if the same initiative is placed on two linked boards, the first linked board is named and the row appears once.
- The program dashboard now asks two questions in two sections; the separation is the point, not duplication.
