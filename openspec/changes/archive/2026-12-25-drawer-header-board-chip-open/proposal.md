# Proposal

## Why

The drawer header for a card opened from the **Dependencies from other boards** workflow showed
an **Open on board** button, the issue type chip and a separate board chip, plus the watch,
Connections, More and Close controls. In the 460px drawer the type and board chips were squeezed
below their contents and truncated to "INI…" and "On Te…".

## What Changes

- Show the type chip first, whole, in the utility row.
- On a card from another board, make the board chip itself the **Open on board** action: one control
  names the board and opens the card on that board, instead of an Open button and a separate chip.
- Keep **Open on board** for panels opened away from a board when no board chip is drawn.
- Let chips wrap whole within the left side of the utility row when space is tight rather than
  trimming their labels, while controls keep their size.
- Update browser coverage, guides and the board-model spec.

Out of scope: changing drawer controls, navigation or the title row.

## Capabilities

### Modified Capabilities

- `board-model`: the drawer's utility row shows whole type and board chips, and the board chip opens
  the card on its own board.
