# Proposal

## Why

Full cards still carry more space than their dense reading needs: the side inset remains 8px,
and the body, footer and exit-criteria bands each add 6–8px of vertical padding around the title,
tag, due date and checklist. On a column of Full cards those repeated gaps add up and make the
face feel looser than its information.

## What Changes

- Reduce the horizontal inset on all card faces from 8px to 6px, including the header strip,
  body, Summary rows/footers, Full footer, exit-criteria section and external dependency bodies.
- Tighten Full card vertical rhythm: 6px body top/bottom padding with a 4px gap between rows;
  4px top/bottom padding on the footer and exit-criteria section; 1px vertical padding on a
  checklist row.
- Keep Summary's title-row vertical padding, card heights governed by their content, typography,
  chip sizes and colours unchanged.

Out of scope: changing card widths, line heights, chip shapes, header strip height, or Summary and
Compact vertical spacing beyond the shared 6px side inset.

## Capabilities

### Modified Capabilities

- `board-model`: card faces use 6px horizontal padding, and Full card vertical spacing is tighter.

## Impact

- `src/components/Card.tsx`, `src/components/CardParts.tsx`,
  `src/components/card/CardFooter.tsx`, `src/components/BoundaryWorkflow.tsx`
- `src/components/Card.test.ts`, `e2e/card.spec.ts`, `e2e/exit-criteria.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`, `docs/using.md`
