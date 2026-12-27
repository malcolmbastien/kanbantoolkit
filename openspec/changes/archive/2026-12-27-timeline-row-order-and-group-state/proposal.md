# Proposal

## Why

The timeline offered fixed sorting and view-local collapse state, so a reader could not arrange
rows inside a group, share the arrangement, or keep explicit open/closed groups across a reload.

## What Changes

- Add **Manual order** to Sort within groups. Rows inside a group carry up/down buttons, Alt+↑/↓
  on the focused row name and a drag grip on a wide window; reordering changes only view state.
- Store manual row order in the URL (`tlorder`) and saved views.
- Store explicit group expansion choices in the URL (`tlopen`, `tlclosed`) and saved views so
  expanded/collapsed groups survive reload and shared links; board changes reset them.

Out of scope: inline editing from label columns and persisting these readings in workspace data.
