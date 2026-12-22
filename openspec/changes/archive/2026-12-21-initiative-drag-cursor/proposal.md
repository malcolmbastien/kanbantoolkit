# Proposal

## Why

- While dragging an initiative, another initiative card kept its pointer cursor, so hovering a
  card in a refusing column showed a hand instead of the no-drop cursor the column's empty space
  showed. It suggested a drop that the section would refuse.

## What Changes

- While an initiative is in the air, its flow's cards give up pointer events so the cell beneath
  answers the pointer, hover and cursor.
- Show the grabbing hand where the drop would be accepted and the no-drop cursor where it is
  refused, including over another card in the refusing section.
- Keep the existing refusal marker on the flow and the rule that a refusal leaves the initiative
  where its work put it.

Out of scope: move rules, cards-flow drags, touch lift timing and refusal announcements.

## Capabilities

### Modified Capabilities

- `board-model`: an initiative drag's cursor always reflects the destination under the pointer.

## Impact

- `src/components/BoardSummary.tsx`
- `e2e/flows.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
