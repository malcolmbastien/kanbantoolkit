# Proposal

## Why

Ticks are a judgement about a card's readiness to move, but ticking or unticking an exit criterion
was the one card change that left no entry in the card's Flow & History. A reader could not tell
who marked a criterion done or when, or see the sequence of ticks beside the moves.

## What Changes

- `toggleCriterionCheck` appends an `edited` history entry with `logEntry`'s author and time:
  `Ticked exit criterion “<text>”` or `Unticked exit criterion “<text>”`. If no lane lists the
  criterion any more (an orphaned tick unticked), the entry reads without a name:
  `Unticked exit criterion`.
- No-op calls (unknown criterion, archived card, or the 500-tick ceiling) write no entry.
- The entry is part of the card's log, so it syncs with the item write, lands in the server log and
  appears in Flow & History; it changes no status, rollup, WIP or filters.

Out of scope: logging failed move attempts or lane criteria setting edits (those stay in the board's
design activity), and adding a new log kind or migration.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: ticking and unticking exit criteria is recorded in the card's history.

## Impact

- `src/domain/exitCriteria.ts`, `src/store.ts`
- `src/domain/exitCriteria.test.ts`, `src/store.test.ts`, `server/exit-criteria.test.ts`, `e2e/exit-criteria.spec.ts`
- `docs/{using,reading-a-board,data-model-v2}.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
