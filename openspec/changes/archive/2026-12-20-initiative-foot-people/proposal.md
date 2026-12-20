# Proposal

## Why

At **Full** detail an initiative with people but no due date, link or Done stamp put the people at
the end of the progress row above the bar, while **Summary** put them in the footer band beneath
the bar. The same reading moved depending on the level of detail.

## What Changes

- Initiative cards show their people in the footer band beneath the progress reading at **Summary**
  and **Full** alike, even when people are the only content in that band.
- Regular cards keep their existing foot.

Out of scope: the progress bar's counts, rollup and status rules, and the layout of regular cards.

## Capabilities

### Modified Capabilities

- `board-model`: an initiative’s people keep one place in the foot at Summary and Full.

## Impact

- `src/components/Card.tsx`
- `src/components/Card.test.ts`
- `e2e/detail.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
