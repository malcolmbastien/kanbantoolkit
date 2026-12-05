# Design

## Context

See `docs/reading-a-board.md` and `AGENTS.md` for the lane model. An initiative's section is derived from `rollupOf`, while its cell inside the section is arranged by its placement. The cards-flow WIP rule lives in `moveCard` and considers card lanes only.

## Goals / Non-Goals

**Goals:**

- Reuse the existing WIP vocabulary and visuals.
- Keep the limit derived and warning-only.
- Keep the new count independent of filters.

**Non-Goals:**

- Enforcing initiative-section limits on card moves.
- Limiting a band or a portfolio strategy-map objective group.
- Persisting any new state or changing `PERSIST_VERSION`.

## Decisions

- **Count from `initiativeRanks` over the board's own initiatives.** The section badge and the warning already share this population; counting cards or placements would describe a different thing.
- **Use `wipState(total, section.wipLimit)`.** The state machine is the same one cards use, so `at` and `over` cannot drift.
- **Show limits only on the board's own initiatives flow.** A band or objective group is a narrowed reading, not the board's flow, so it does not own a limit.
- **Do not touch `moveCard`.** The requirement is a warning; a move rule would make a derived, cross-level fact block a local action.

## Risks / Trade-offs

- A card move can change the count several levels up → the warning follows the derived reading rather than trying to predict the move.
- A section can be over its limit through ordinary work → over-limit is a reading, not a failure; the board keeps the work usable.
