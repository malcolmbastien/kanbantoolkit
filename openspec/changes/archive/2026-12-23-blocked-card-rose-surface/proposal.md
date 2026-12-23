# Proposal

## Why

- Blocking a card only tinted its header strip; the body and footer stayed white, so the state did
  not colour the whole card.
- The header needed to stay a step stronger than the body once the whole surface took the rose wash.

## What Changes

- Give a blocked card's entire surface the rose-50 wash: card background, body, footer and
  exit-criteria section, and a blocked Compact row.
- Strengthen the blocked header strip to rose-100, with the blocker callout also rose-100 and
  rose-200 hairlines and priority-square border.
- Keep the type's 4px cap, icon and label ink, the rose-300 outer border, the solid Blocked pill and
  Mini's type-coloured tile with its rose marker.

Out of scope: Mini's type-colour tile and the server data model.

## Capabilities

### Modified Capabilities

- `board-model`: a blocked card takes the rose surface throughout with a stronger rose-100 header.

## Impact

- `src/components/Card.tsx`, `src/components/CardParts.tsx`, `src/components/card/CardFooter.tsx`
- `src/components/Card.test.ts`, `e2e/card.spec.ts`, `e2e/detail.spec.ts`, `e2e/theme.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`
