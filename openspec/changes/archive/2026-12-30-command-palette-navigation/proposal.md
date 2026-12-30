# Proposal

## Why

The command palette could reach boards, cards and actions but not the workspace places, categories,
labels, or the open board's views and Discovery/Delivery flows. A person had to leave the palette and
use the rail or the top bar's menus.

## What Changes

- Offer **Workspace Home**, **Today**, **Files**, every workspace **Category** (including
  **Uncategorized**) and every **Label** from the command palette anywhere.
- While a board surface is on screen, offer every view that board offers from `boardViews`, including
  the **Discovery** and **Delivery** flows, and omit board views on workspace views.
- Category and label commands open Workspace Home at that single selection; workspace commands keep
  the board-design leave confirmation and workspace destinations close the palette.

## Capabilities

### Modified Capabilities

- `board-home`: command palette workspace destinations and board views.
- `workspace-today`: Today is reachable from the command palette.
- `attachments`: Files is reachable from the command palette.
