# Proposal

## Why

When a card opened in the side drawer lived on another board, its board chip read "On Team Nova"
instead of simply naming the board. The extra word made the link read like a sentence fragment and
took width from the narrow utility row.

## What Changes

- The drawer's board chip label SHALL be the board's own name without an **On** prefix.
- Its existing accessible name and action — opening the card on that board — stay unchanged.
- Update the drawer browser tests and guides.

Out of scope: other "On <board>" readings outside the drawer header, such as the Mini hover card.

## Capabilities

### Modified Capabilities

- `board-model`: the drawer board chip reads the board's own name without an "On" prefix.
