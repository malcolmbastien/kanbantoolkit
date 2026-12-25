# Proposal

## Why

On a wide board, clicking the board's empty ground dismisses an open card drawer, but leaves the
**Card filters** and **Board activity** drawers open. Those are the same kind of side drawer beside
the board, so the same press should dismiss whichever one is open.

## What Changes

- A press on the board's empty ground dismisses an open **Card filters** or **Board activity**
  drawer on a wide board, just as it dismisses a card drawer.
- Presses inside a drawer, on cards, or on controls that open their own panel keep their existing
  behavior. Handheld panels still cover the board and close from their own Close control.

Out of scope: Escape handling, opening one side drawer over another, and handheld layouts.

## Capabilities

### Modified Capabilities

- `board-model`: pressing the board's empty ground dismisses any open board side drawer.
