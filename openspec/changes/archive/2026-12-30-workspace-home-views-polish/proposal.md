# Proposal

## Why

The Workspace Home board library and shared rail need polish after the first pass: categories and
labels should read as larger selections rather than additive filters, the rail needs aligned factual
counts (including Today's urgent work), templates should look distinct and compact, the List view
and template count are unnecessary, and reading-cell labels must never clip.

## What Changes

- Make category and label clicks single, mutually exclusive selections: each replaces the
  **Workspace Home** title with its selection name and shows its boards; labels no longer start a
  multi-selection.
- Add aligned counts to categories and labels in the rail and show Today's all-issues count plus a
  red overdue-or-blocked count in the Today rail entry.
- Remove the board **List** view and its layout URL state; boards are always cards.
- Redesign template cards as compact, distinct dashed-indigo design-sheet cards, and remove the
  template count from the rail and template type filter.
- Rework board reading cells so labels wrap without truncation — **No coverage** reads in full.
- Update docs, browser coverage and OpenSpec deltas.

## Capabilities

### Modified Capabilities

- `board-home`: single category/label selections replace the title; aligned category/label counts;
  cards-only layout; compact distinct templates with no count; unclipped reading labels.
- `workspace-today`: the Today rail entry counts all assigned issues and overdue/blocked issues.

## Out of Scope

- Changing board templates' design semantics or the template editor flow.
- Changing categories/labels vocabulary, sync or persistence.
- Adding new board filters or workspace navigation places.
