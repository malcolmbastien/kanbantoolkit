# Proposal

## Why

Shift-clicking a card starts or extends a multi-selection, but shift-clicking one of the Full
card’s exit-criteria rows toggled the criterion instead. The row sits on the card’s surface, and the
modifier that means “select this card” should win there too.

## What Changes

- Shift-clicking an exit-criteria row on a Full card selects/extends the card’s multi-selection and
  leaves the criterion unchanged.
- A plain click still ticks or unticks the criterion without opening or dragging the card.

## Capabilities

### Modified Capabilities

- `board-model`: shift-click on a checklist row is the card’s multi-select gesture.

## Impact

- `src/components/{Card,CardParts}.tsx`
- `e2e/exit-criteria.spec.ts`, `docs/using.md`, `AGENTS.md`
- `openspec/specs/board-model/spec.md`
