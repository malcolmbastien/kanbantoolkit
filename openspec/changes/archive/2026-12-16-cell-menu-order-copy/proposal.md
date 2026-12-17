# Proposal

## Why

The cell settings menu listed exit criteria above policy, separating the cell's rules of play from
the two pieces of configuration that follow it. Two helper lines also repeated detail the controls
already communicate.

## What Changes

- In the cell settings popover, **Policy** now comes before **Exit criteria**.
- The Kind helper keeps only the flow-efficiency sentence, dropping the line about Backlog and
  Not Started defaulting to Queue.
- The Policy field drops the "Shown to the board via the lane's info icon." helper line.

## Capabilities

### Modified Capabilities

- `board-model`: the cell settings popover orders Policy before Exit criteria and trims helper copy.

## Impact

- `src/components/LaneSettings.tsx`
- `e2e/exit-criteria.spec.ts`
- `openspec/specs/board-model/spec.md`
