# Proposal

## Why

- The Compact icon sat loose on the white row beside the 4px accent bar, while Full and Summary
  put the icon inside their coloured header section. Compact should match that relationship.

## What Changes

- Turn the Compact left accent into a soft-tint type slice beside the 4px saturated cap, with the
  coloured type icon embedded inside it.
- Keep the icon-only rule (no type label words), and keep a plain 4px edge for iconless types.
- Apply the same embedded accent to typed external dependency cards at Compact.

Out of scope: Compact row height, title truncation, hover reading, Mini tiles.

## Capabilities

### Modified Capabilities

- `board-model`: Compact rows embed the type icon in the tinted left accent slice.

## Impact

- `src/components/CardParts.tsx`, `src/components/Card.tsx`, `src/components/BoundaryWorkflow.tsx`
- `src/components/Card.test.ts`, `e2e/detail.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`, `docs/using.md`
