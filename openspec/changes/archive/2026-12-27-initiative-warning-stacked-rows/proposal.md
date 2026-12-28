# Proposal

## Why

Initiative warnings were expandable chips inside the drawer fieldset. In a read-only drawer those
buttons were disabled, so the reasons could not be opened, and the warning header repeated an
Open on the board link already carried by the off-board notice.

## What Changes

- Render initiative warnings with the same stacked pill-above-reason rows and dividers as card and
  parent warnings.
- Show each warning's reason and affected cards directly, with no chip strip, expand chevron or
  chip-scrolling strip.
- Remove the warning header's Open on the board link; the off-board notice carries the one board
  link.

Out of scope: warning rules, counts, dashboard Health and row content itself.
