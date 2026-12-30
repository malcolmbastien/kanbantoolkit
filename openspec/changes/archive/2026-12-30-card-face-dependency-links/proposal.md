# Proposal

## Why

A Full card told a reader that it was **Waiting on N**, but not which work, or what waits on it.
The face should name its dependency links explicitly, with each linked item's current stage, while
keeping the drawer as the place to add and remove links.

## What Changes

- Resolve each card's non-archived dependency links in both directions from the board model.
- Draw a **Links (N)** section on Full cards below the footer and exit-criteria checklist with
  **Depends on** (*must finish first*) and **Waiting on this** (*waiting on this card*).
- Make each row a control that opens the linked item where it lives, marks links on another board,
  and stays disabled when the card is locked, read-only or inert.
- Keep satisfied and closed links visible; keep archived links in the drawer only and keep the
  existing **Waiting on N** open-count door separate.

## Capabilities

### Modified Capabilities

- `dependencies`: Full card faces list their dependency links.
