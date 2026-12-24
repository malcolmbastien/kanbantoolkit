# Design

The Overview's properties section becomes a native `<details>` (`data-overview-details`,
keeping `data-overview-properties`) with a `<summary>` grid above the existing fields wrapper
(`data-overview-fields`). Native details gives keyboard activation, focus and `[open]` state
without adding component state; the panel is keyed by item id, so each card opens folded again.

The summary is a definition grid of populated facts only, read from the same derivations as the
expanded fields:

- **Status & column** uses the stage dot and `moveTargets` for the current column path (Status
  alone for an initiative, archived item or card without a cards-flow column).
- **Priority** uses `PRIORITY_META`; omitted when None.
- **Parent** is the attributed objective title or the decomposition parent title.
- **People** renders the assigned people with their avatars.
- **Tags**, **Target window**, **Due**, **External link** and **Created by** appear when they have
  a value.

Rows use a two-column grid; a lone field spans both columns. Tags, target window and due values
reuse `chipColors`, `dueDay`/`DueChip` and the same labels the expanded fields read.

The Expand/Collapse pill stacks both labels in one CSS grid cell and toggles visibility through
`[data-overview-details][open]` rules in `src/index.css`, so its width is the wider label's width
and never changes when toggled. A small stylesheet rule also hides the native summary marker and
rotates the chevron when open.

The fields wrapper retains the existing property order, controls, disabled states and
validation; warnings remain before the Details card and the content sections remain after it.
