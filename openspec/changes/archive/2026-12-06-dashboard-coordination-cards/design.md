# Design

## Context

`flowColumns` reads `cardsFlows(flows, boardId)`. The demo's `workflow` creates a cards flow for every board, including programs and the portfolio, and leaves it empty. The dashboard therefore showed four zero columns on a board that cannot hold a card.

## Goals / Non-Goals

**Goals:**

- Decide the card-column reading from the board's type, not from the presence of an empty flow.
- Tell the reader where to find the cards.
- Leave team dashboards, including their empty columns, unchanged.

**Non-Goals:**

- Generating cards or flows for coordination boards.
- Aggregating linked cards into the program dashboard.
- Changing the board model or the demo data.

## Decisions

- **`isAggregating(board)` decides.** It is the same rule the toolbar and palette use to say whether a board makes cards. `flowColumns` returns no groups for an aggregating board, so no empty columns can be rendered.
- **A note replaces the section.** A program note says its cards live on the team boards it links; a portfolio note says they live on the team boards beneath it. This is the answer to the question the zeroes used to raise.
- **A team board keeps its columns.** An empty column there is a real reading about the team's queue, so it remains.

## Risks / Trade-offs

- A coordination board with a legacy non-empty cards flow would no longer show it. That is the intended boundary: a coordination board is not a place where cards are worked.
