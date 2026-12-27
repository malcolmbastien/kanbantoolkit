# Proposal

## Why

Mapped initiative rows were flex rows whose varying title, origin, progress and status widths
moved the facts to different horizontal positions from row to row. The reference layout aligns
each fact in its own column so a reader can scan initiatives down the list.

## What Changes

- Use a fixed-column CSS grid for mapped initiative rows at wide (`lg`+) widths: chevron, stage
  badge, flexible title, board origin, bounded progress bar, percentage, status and avatar columns
  line up across every row; narrow widths keep the wrapping flex row.
- Add browser coverage that maps a second initiative and asserts every column starts at the same
  x across rows.
- Update guides, AGENTS and the spec; archive and validate.

Out of scope: changing row ordering, warning counts, expandable rollup contents or mobile wrapping.
