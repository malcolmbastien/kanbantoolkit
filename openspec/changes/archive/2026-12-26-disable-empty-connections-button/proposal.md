# Proposal

## Why

The side drawer's **Connections** button appeared live on every non-portfolio, non-archived
card, even when the card had no hierarchy or dependency connections anywhere in the workspace.
Pressing it scoped the lens to nothing.

## What Changes

- Add pure `itemHasConnections(graph, itemId)`: true when any decomposition edge or dependency
  link touches the item; attribution and description mentions do not count.
- Disable the drawer's Connections button when that check is false, keeping it visible with a
  title saying the item has no connections.
- Update unit and e2e coverage, guides, AGENTS and the dependencies spec.

Out of scope: the board-wide Connections toggle and portfolio boards (which hide the drawer button).
