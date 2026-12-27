# Proposal

## Why

The timeline can now filter and group the plan and draw wait-for dependencies, but a reader still
cannot recolour bars by the question they are asking, narrow the dependency layer to violations,
or see links whose endpoint is collapsed or scrolled off screen.

## What Changes

- Add a **Colour by** lens (stage default, health, owner, board) that paints bars and milestones
  and shows a matching legend. It is a reading only and lives in the URL (`tlcolor`) and saved views.
- Add a **Conflicts only** dependency toggle that narrows drawn lines and notices to overlapping
  target dates (`tlconflict`), without changing the underlying links.
- Add compact notices for dependencies with a collapsed or off-screen endpoint; selecting one
  opens the same dependency detail as a visible line.

Out of scope: editing dates or dependencies on the chart (Phase 2), critical path, cascade and
baseline comparison (Phase 3).
