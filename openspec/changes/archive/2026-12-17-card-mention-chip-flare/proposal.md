# Proposal

## Why

Inline card mentions in a description read as plain `#Title` text. Giving them a small card mark
and a live status badge makes the referenced work recognisable at a glance without turning the
reference into an edge or storing a second copy of its state.

## What Changes

- Card mention chips in descriptions draw a small card mark, the target's current title, and a
  status badge (`Backlog`, `Not Started`, `In Progress`, `Done`) from the target's derived stage.
- The badge follows the target when it moves or its rollup changes; an initiative reads its rollup
  bucket. A missing target keeps its saved label and draws no badge.
- The description's stored markdown is unchanged: status is never stored on the reference, and
  the chip still opens the target card.

## Capabilities

### Modified Capabilities

- `board-model`: description card chips show a card mark, title and live derived status badge.

## Impact

- `src/components/DescriptionEditor.tsx`, `src/domain/derive.ts`, `src/lib/referenceMarkup.ts`
- `src/domain/derive.test.ts`, `e2e/references.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `docs/data-model-v2.md`, `AGENTS.md`
- `openspec/specs/board-model/spec.md`
