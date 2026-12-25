# Proposal

## Why

On a board with nested splits, a container header and the leaf cells beneath it wear the same header
treatment, so a person dragging a card cannot tell which columns accept it. Container headers refuse
the drop while their nested rows and leaf cells take it, which reads as columns that mysteriously
do not work.

## What Changes

- Split container headers read as groups: a columns/rows layout icon, and a muted dashed header when
  nested, distinct from the solid header of a leaf cell.
- While a card is in the air, every leaf cell shows a dashed drop-zone outline.
- Split container headers show a no-drop cursor, offer no insertion gap, and refuse a release; leaf
  cells at any nesting depth accept the drop.

Out of scope: changing where cards land within a cell, the drag rule for WIP or exit criteria, or
the initiatives flow's cell drop rules.

## Capabilities

### Modified Capabilities

- `board-model`: split container headers read as groups and leaf cells are the visible drop targets.
