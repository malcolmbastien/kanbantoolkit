# Proposal

## Why

Every card face inset its header strip, body, title, marks and footer by 12px from each side, which
left columns feeling padded and spent horizontal room that dense card details need. The card's
vertical rhythm was already tightened to 8px, so the side insets felt wider than the card's own
shape.

## What Changes

- Use 8px left and right padding across card faces: the type/kind header strip, Full and Summary
  body rows, footers, the exit-criteria checklist and external dependency card bodies.
- Align the priority mark, type label, title and details to the same 8px edge.
- Reduce a Compact row without a left accent to 8px leading padding; keep its tighter trailing
  inset.

Out of scope: card heights, vertical spacing, type colours, typography, board columns, drawer
layout and non-card surfaces.

## Capabilities

### Modified Capabilities

- `board-model`: card faces keep tight 8px horizontal padding, including type header, priority,
  title, footers and dependency cards.

## Impact

- `src/components/Card.tsx`, `src/components/CardParts.tsx`,
  `src/components/card/CardFooter.tsx`, `src/components/BoundaryWorkflow.tsx`
- `src/components/Card.test.ts`, `e2e/card.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`, `docs/using.md`
