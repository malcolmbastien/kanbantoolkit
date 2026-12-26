# Proposal

## Why

In Edit layout the workflow mark's hover state was too subtle and the editable name gave no cue
until hovered, so people had to discover both by accident.

## What Changes

- Give the workflow mark button and editable title a persistent dashed indigo outline, soft tint
  and small pencil cue whenever Edit layout is open; hover and focus deepen the outline.
- Keep the appearance popup, title rename behavior and read-mode header unchanged; the boundary
  workflow keeps its fixed mark.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: read-mode workflow headings, workflow description fields and lane controls.

## Capabilities

### Modified Capabilities

- `board-model`: Edit layout shows persistent edit affordances on a workflow's mark and name.
