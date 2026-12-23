# Proposal

## Why

- The Soft Tint + Cap header strip measured 33px at both Full and Summary, which read too tall
  on a dense board and gave Summary the same header weight as Full.

## What Changes

- Reduce the Full card header strip to 28px and the Summary strip to 24px, keeping the 4px cap.
- Keep the type icon, label, status pill and 20px priority square; Summary simply uses less
  vertical padding so the two densities differ.

Out of scope: header tokens, body and footer layout, status/priority marks.

## Capabilities

### Modified Capabilities

- `board-model`: the card type header strip height at Full and Summary.

## Impact

- `src/components/CardParts.tsx`, `src/components/Card.tsx`
- `e2e/card.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`
