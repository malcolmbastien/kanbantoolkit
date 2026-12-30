# Proposal

## Why

The archived-boards control was repeated as an icon beside every category in the Workspace Home
rail. That made the sidebar busier and hid a workspace-wide reading behind per-category icons. A
single **Archived** button on the board-type filter row keeps the control with the other home
filters and still honours the current category or label selection.

## What Changes

- Remove the archived icon/button from every category row in the Workspace Home rail.
- Add one **Archived** button at the right of the board-type filter row (`All`, `Team`, `Program`,
  `Portfolio`), showing the archived count for the current selection.
- Pressing it opens the archived boards in the current category/label and band selection; with no
  category or label selected it lists every archived board. A back action returns to the live
  boards, and archived boards remain read-only until unarchived.
- Update browser tests, guides and the `board-home` capability spec.

## Capabilities

### Modified Capabilities

- `board-home`: archived boards are reached from the Archived button on the type-filter row rather
  than from per-category rail controls.

## Out of Scope

- Changing archived-board read-only rules, restoring, or the per-board Archive menu action.
