# Proposal

## Why

Workspace Home's archived action changed page but kept its label, its filter row used the tiny
micro type scale, and the rail cut off ordinary category and label names. Today's High Priority
tile was visually indistinguishable from the neutral Open issues tile.

## What Changes

- While viewing archived boards, the **Archived** button becomes **Back to <selection or boards>**
  in place; the duplicate back action in the archived section header is removed.
- The **Archived** button always shows its archived-board counter, including zero.
- Increase all buttons on the board-type filter row (All, Team, Program, Portfolio and Archived)
  from the micro scale to the readable body size.
- Give the Workspace Home rail more width and tighter row action slots so category and label names
  display in full, with a title tooltip for genuinely longer names.
- Give Today's **High Priority** tile a soft warm accent distinct from the neutral Open issues cell
  and the red Overdue/Blocked warning surfaces.

## Capabilities

### Modified Capabilities

- `board-home`: archived toggle transforms to Back to…, always counts, filter row is readable and
  rail names are readable.
- `workspace-today`: High Priority tile carries a soft priority accent.

## Out of Scope

- Changing Today's counts, filters, ordering or warning colours.
- Changing archived-board read-only rules or unarchive behaviour.
