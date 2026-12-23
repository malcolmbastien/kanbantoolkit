# Proposal

## Why

- Full cards carried slightly too much vertical air around their header, body rows and footer.
- The Summary title sat low in its body row, closer to the footer than the header.

## What Changes

- Tighten the Full card body to 8px top/bottom padding and 6px gaps, with 6px/8px footer and
  exit-criteria padding and a 6px-padded blocker callout.
- Apply the same tight spacing to wide initiative cards at Full.
- Centre the Summary title row with 4px top and bottom padding so it sits higher between the
  header and footer.

Out of scope: header strip heights, card widths, typography, fields and footer contents.

## Capabilities

### Modified Capabilities

- `board-model`: Full card body/footer spacing and Summary title row padding.

## Impact

- `src/components/Card.tsx`, `src/components/CardFooter.tsx`, `src/components/CardParts.tsx`
- `e2e/card.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`
