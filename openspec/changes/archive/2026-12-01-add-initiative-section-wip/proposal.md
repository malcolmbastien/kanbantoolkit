# Proposal

## Why

Initiative sections can become overloaded without anybody noticing: the section a card's work rolls an initiative into is derived, so a person moving a card can push an outcome into In Progress without ever touching the initiative itself. Teams asked for the same visual limit cards already have, without turning a derived reading into a move rule.

## What Changes

- An initiatives section can carry a WIP limit.
- The count is the initiatives whose rollup places them in that section, not the cards below them.
- The section shows the existing at-limit and over-limit warning language.
- The limit is **warning only**: a card move is never held or refused because an initiative rolled into a full section.
- Cards-flow WIP enforcement is unchanged.

## Capabilities

### New Capabilities

- `initiative-wip`: how an initiatives section counts its load and warns when a limit is reached.

### Modified Capabilities

_None._

## Impact

- `src/components/BoardSummary.tsx`
- `src/domain/lanes.ts` (`wipState`)
- `docs/warnings.md`, `docs/reading-a-board.md`, `AGENTS.md`
- `e2e/wip.spec.ts`
