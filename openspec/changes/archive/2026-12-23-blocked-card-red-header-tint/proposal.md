# Proposal

## Why

- A blocked card kept its type-tinted header strip, so the header still read as the type's normal wash
  while only the border, hairline, status pill and callout carried the blockage.
- A red header tint makes the blocked state visible at a glance before reading the Blocked pill.

## What Changes

- When a card is blocked, override the default type-tinted header strip background to the rose-50 red
  tint and keep its hairline and the priority-square border rose-200.
- Keep the type's 4px cap, icon and label ink so the card still says what it is.
- Keep the outer rose-300 border, white body and footer, Blocked pill and rose-50 blocker callout.

Out of scope: Compact's left accent and Mini's colour tile, which do not carry a header strip.

## Capabilities

### Modified Capabilities

- `board-model`: blocked cards override their header strip tint to rose while keeping the type cap
  and label colours.

## Impact

- `src/components/CardParts.tsx`, `src/components/Card.tsx`, `src/components/Card.test.ts`
- `e2e/card.spec.ts`, `e2e/detail.spec.ts`, `e2e/theme.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`
