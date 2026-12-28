# Proposal

## Why

Activating a lane's undated count could leave the side drawer showing an unrelated item while the
tray highlighted the lane's undated work. The drawer should follow the selection the link makes.

## What Changes

- When a lane has one undated item, activating its undated count selects and opens that card's
  drawer.
- When a lane has several undated items, its count highlights those cards and dismisses any open
  drawer that does not show one of them; a drawer already showing one of the highlighted items
  stays.
- Selecting an undated card continues to open that card's drawer and outline it alone.

Out of scope: how undated cards are displayed and scheduled.
