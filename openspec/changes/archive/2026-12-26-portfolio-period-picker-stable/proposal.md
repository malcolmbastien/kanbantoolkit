# Proposal

## Why

The period summary's focus label changed width between `Current period` and `Period` when the
reader picked another period, moving the period dropdown horizontally under their pointer.

## What Changes

- Give the focus label a fixed-width slot so the period picker keeps the same x position across
  period selection changes.
- Add a browser regression asserting the picker's x position is unchanged after switching periods.
- Update guides, AGENTS and the spec; archive and validate.

Out of scope: periods list contents, picker options, objective sets or the period summary layout.
