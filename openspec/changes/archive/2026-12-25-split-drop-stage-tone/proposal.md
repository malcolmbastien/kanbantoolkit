# Proposal

## Why

Dashed headers made split containers look washed out against the board, and dashed drop outlines
around every leaf cell were visually noisy. A container should say which stage column it belongs
to, while staying distinct from the leaf cells that take drops.

## What Changes

- Split container headers inherit their top-level column's stage header tint and ink, keeping a
  columns/rows layout glyph to mark them as groups; leaf cell headers stay solid.
- Remove the dashed drag outline from leaf cells while keeping container headers as no-drop groups.
- Keep leaf cells at any nesting depth as the places that accept a dropped card.

Out of scope: changing the drag rule for WIP or exit criteria, or the initiatives flow.

## Capabilities

### Modified Capabilities

- `board-model`: split container headers carry their stage tone and leaf cells show no dashed drag outline.
