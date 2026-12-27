# Proposal

## Why

The Timeline read-parity slice added scales, dependencies and basic filtering, but a planner still
could not regroup the plan, choose which facts the frozen column carries, share the complete
reading in a URL, or save a timeline reading for later.

## What Changes

- Add grouping (hierarchy, board, primary owner, stage, priority) with synthetic group headings,
  sorting within groups (start, end, title, priority), and label-column toggles (dates, board,
  type/kind, status, owner, progress).
- Carry the full timeline reading in the URL (`tlgroup`, `tlsort`, `tlq`, owner/board/stage/
  priority, warnings/done flags, dependency visibility, columns) and keep legacy navigation clean.
- Save browser-local timeline views per board with Apply, Active marker, Update, Delete and a
  defensive storage parser.
- Show matching counts on filter choices under every other active filter.

Out of scope: direct editing, dependency authoring, critical path/cascade and baseline (Phase 2+).
