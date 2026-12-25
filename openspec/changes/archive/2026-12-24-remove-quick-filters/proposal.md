# Proposal

## Why

The quick status filter menu added a split chevron passed through the Filters control and several
usability edge cases around its menu, the floating notice and the bar controls. The filter drawer
already carries every status filter and saved sets.

## What Changes

- Remove the **Quick filters** chevron, menu and keyboard handling from the board's secondary bar.
- Restore **Filters** as one button that opens the Card filters drawer, with no count badge.
- Remove the quick-menu conditions from the floating **Filters active** notice and the secondary
  bar requirement; the notice still floats centered at the top of the board and no Clear filters
  button appears in the secondary bar.
- Remove quick filter tests and documentation.

Out of scope: the filter drawer's status filters, saved filters, the floating notice and its
centered placement.

## Capabilities

### Modified Capabilities

- `board-model`: no quick status menu; Filters is one button and the notice no longer waits on a
  quick menu.
