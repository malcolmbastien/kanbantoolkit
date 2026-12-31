# Proposal

## Why

Workspace settings sat after the Categories and Labels lists in a scrolling rail, so on shorter
windows or a workspace with many categories and labels the foot entry scrolled out of sight.

## What Changes

- Pin **Workspace settings** as a sticky footer at the bottom of the shared workspace rail.
- Keep the rail's navigation, Categories and Labels in a scrollable region above it so the footer
  stays visible while those lists move.
- Add browser coverage for the pinned footer and update guides and the `board-home` capability spec.

## Capabilities

### Modified Capabilities

- `board-home`: the workspace rail pins Workspace settings in a footer while its other content scrolls.

## Out of Scope

- Moving Workspace settings out of the rail or changing its destination.
- Changing the rail's section contents on Home, Today, Files or Workspace settings.
