# Proposal

## Why

A selected external dependency card wore a **linked** badge with its own link glyph, while an
initiative card showing its connections used the connector mark. The one-off glyph added a second
symbol for the same relationship.

## What Changes

- The boundary card's selected **linked** badge uses the same connector icon as an initiative card's
  connections badge.
- The badge text, selection state, connector strings and dependent highlighting stay unchanged.

## Capabilities

### Modified Capabilities

- `board-model`: a selected external dependency card wears the same connector mark as an initiative
  card's connections badge.

## Impact

- `src/components/BoundaryWorkflow.tsx`
- `e2e/boundary.spec.ts`
- `docs/reading-a-board.md`, `openspec/specs/board-model/spec.md`
